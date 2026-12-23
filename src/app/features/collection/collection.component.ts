import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import MAGIC_CATALOG_RAW from '../../core/data/magic-catalog.json';
import RIFTBOUND_CATALOG_RAW from '../../core/data/riftbound-catalog.json';
import { TranslationKey } from '../../core/data/translations';
import {
  CollectionCatalogCard,
  CollectionGameId,
  OwnershipFilter
} from '../../core/models/collection.model';
import { AuthService } from '../../core/services/auth.service';
import { CollectionService, normalizeRiftboundCardName } from '../../core/services/collection.service';
import { LanguageService } from '../../core/services/language.service';
import { ToastService } from '../../core/services/toast.service';
import { ParsedMagicImportRow, parseMagicCollectionCsv } from '../../core/utils/magic-csv-import';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

const RIFTBOUND_CATALOG = RIFTBOUND_CATALOG_RAW as unknown as readonly CollectionCatalogCard[];
const MAGIC_CATALOG = MAGIC_CATALOG_RAW as unknown as readonly CollectionCatalogCard[];
const PAGE_SIZE = 48;

const MTG_COLOR_MAP: Record<string, string> = {
  W: 'White',
  U: 'Blue',
  B: 'Black',
  R: 'Red',
  G: 'Green'
};

export interface SetSummary {
  readonly name: string;
  readonly total: number;
  readonly owned: number;
}

@Component({
  selector: 'app-collection',
  standalone: true,
  imports: [IconComponent, TranslatePipe],
  templateUrl: './collection.component.html',
  styleUrl: './collection.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CollectionComponent {
  readonly collectionService = inject(CollectionService);
  readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);
  private readonly langService = inject(LanguageService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  private scryfallTimer: ReturnType<typeof setTimeout> | null = null;
  private scryfallAbort: AbortController | null = null;

  constructor() {
    const initialGame = this.route.snapshot.queryParamMap.get('game');
    if (initialGame === 'magic' || initialGame === 'riftbound') {
      this.activeGame.set(initialGame);
      this.gamePicked.set(true);
    }
    this.destroyRef.onDestroy(() => this.cancelPendingScryfall());
  }

  readonly activeGame = signal<CollectionGameId>('riftbound');

  /** Primero se elige el juego; después aparece su colección. */
  readonly gamePicked = signal<boolean>(false);
  readonly filtersOpen = signal<boolean>(false);
  readonly summaryOpen = signal<boolean>(false);
  readonly activeTab = computed(
    () => this.gameTabs.find((tab) => tab.id === this.activeGame()) ?? this.gameTabs[0]
  );
  readonly activeFilterCount = computed(
    () =>
      [this.selectedSet(), this.selectedDomain(), this.selectedRarity(), this.selectedType()].filter(
        (value) => value !== 'all'
      ).length
  );

  pickGame(game: CollectionGameId): void {
    this.setActiveGame(game);
    this.gamePicked.set(true);
  }

  changeGame(): void {
    this.gamePicked.set(false);
    this.filtersOpen.set(false);
    this.summaryOpen.set(false);
  }

  toggleFilters(): void {
    this.filtersOpen.update((open) => !open);
    this.summaryOpen.set(false);
  }

  toggleSummary(): void {
    this.summaryOpen.update((open) => !open);
    this.filtersOpen.set(false);
  }

  readonly gameTabs: readonly { id: CollectionGameId; label: string; icon: string }[] = [
    { id: 'riftbound', label: 'Riftbound', icon: 'images/games/riftbound-icon.png' },
    { id: 'magic', label: 'Magic', icon: 'images/games/magic-icon.png' }
  ];

  readonly ownershipFilters: readonly { id: OwnershipFilter; labelKey: TranslationKey }[] = [
    { id: 'all', labelKey: 'collection.filter.all' },
    { id: 'owned', labelKey: 'collection.filter.owned' },
    { id: 'missing', labelKey: 'collection.filter.missing' },
    { id: 'foil', labelKey: 'collection.filter.foil' }
  ];

  readonly selectedSet = signal<string>('all');
  readonly selectedDomain = signal<string>('all');
  readonly selectedRarity = signal<string>('all');
  readonly selectedType = signal<string>('all');
  readonly ownershipFilter = signal<OwnershipFilter>('all');
  readonly searchQuery = signal<string>('');
  readonly visibleLimit = signal<number>(PAGE_SIZE);
  readonly previewCard = signal<CollectionCatalogCard | null>(null);

  /** Resultados de búsqueda en vivo en Scryfall (todas las ediciones de Magic) */
  readonly scryfallResults = signal<CollectionCatalogCard[]>([]);
  readonly scryfallNextPage = signal<string | null>(null);
  readonly scryfallLoading = signal<boolean>(false);
  readonly scryfallError = signal<boolean>(false);

  /** Estado del modal de importación CSV (ManaBox, Moxfield, Archidekt, etc.) */
  readonly importModalOpen = signal<boolean>(false);
  readonly importMode = signal<'merge' | 'replace'>('merge');
  readonly importing = signal<boolean>(false);
  readonly importProgress = signal<string>('');
  readonly importError = signal<string>('');

  readonly domains = computed<readonly string[]>(() =>
    this.activeGame() === 'magic'
      ? ['all', 'White', 'Blue', 'Black', 'Red', 'Green', 'Colorless']
      : ['all', 'Fury', 'Calm', 'Mind', 'Body', 'Chaos', 'Order']
  );

  /** Catálogo activo (incluye cartas extra guardadas desde Scryfall para Magic) */
  readonly activeCatalog = computed<readonly CollectionCatalogCard[]>(() => {
    const game = this.activeGame();
    const base = game === 'magic' ? MAGIC_CATALOG : RIFTBOUND_CATALOG;
    const custom = this.collectionService.getCustomCards(game);
    const live = game === 'magic' ? this.scryfallResults() : [];

    if (custom.length === 0 && live.length === 0) {
      return base;
    }

    const seen = new Set<string>(base.map((c) => c.id));
    const extras: CollectionCatalogCard[] = [];
    for (const c of [...custom, ...live]) {
      if (!seen.has(c.id)) {
        seen.add(c.id);
        extras.push(c);
      }
    }
    return [...extras, ...base];
  });

  readonly activeCardsMap = computed(() => this.collectionService.getCardsMap(this.activeGame()));
  readonly activeSyncState = computed(() => this.collectionService.getSyncState(this.activeGame()));
  readonly activeUniqueOwned = computed(() => this.collectionService.getUniqueOwnedCount(this.activeGame()));
  readonly activeTotalCopies = computed(() => this.collectionService.getTotalCopiesCount(this.activeGame()));
  readonly activeTotalFoils = computed(() => this.collectionService.getTotalFoilCount(this.activeGame()));

  readonly rarities = computed<string[]>(() => {
    const set = new Set<string>();
    for (const c of this.activeCatalog()) set.add(c.rarity);
    return Array.from(set).sort();
  });

  readonly cardTypes = computed<string[]>(() => {
    const set = new Set<string>();
    for (const c of this.activeCatalog()) set.add(c.type);
    return Array.from(set).sort();
  });

  readonly setSummaries = computed<SetSummary[]>(() => {
    const ownedMap = this.activeCardsMap();
    const bySet = new Map<string, { total: number; owned: number }>();

    for (const card of this.activeCatalog()) {
      const current = bySet.get(card.set) ?? { total: 0, owned: 0 };
      current.total += 1;
      if (ownedMap[card.id]) {
        current.owned += 1;
      }
      bySet.set(card.set, current);
    }

    return Array.from(bySet.entries())
      .map(([name, stats]) => ({ name, ...stats }))
      .sort((a, b) => b.owned - a.owned || b.total - a.total)
      .slice(0, 24);
  });

  readonly activeScopeStats = computed(() => {
    const ownedMap = this.activeCardsMap();
    const setFilter = this.selectedSet();
    let total = 0;
    let owned = 0;

    for (const card of this.activeCatalog()) {
      if (setFilter !== 'all' && card.set !== setFilter) continue;
      total += 1;
      if (ownedMap[card.id]) owned += 1;
    }

    const pct = total > 0 ? Math.round((owned / total) * 1000) / 10 : 0;
    return { total, owned, pct };
  });

  readonly estimatedValueEur = computed(() =>
    this.collectionService.computeEstimatedValueEur(this.activeCatalog(), this.activeGame())
  );

  readonly filteredCards = computed<CollectionCatalogCard[]>(() => {
    const ownedMap = this.activeCardsMap();
    const setFilter = this.selectedSet();
    const domainFilter = this.selectedDomain();
    const rarityFilter = this.selectedRarity();
    const typeFilter = this.selectedType();
    const ownFilter = this.ownershipFilter();
    const query = this.searchQuery().trim().toLowerCase();
    const liveIds =
      this.activeGame() === 'magic' && query.length >= 2
        ? new Set(this.scryfallResults().map((c) => c.id))
        : null;

    return this.activeCatalog().filter((card) => {
      if (setFilter !== 'all' && card.set !== setFilter) return false;
      if (domainFilter !== 'all' && !card.domains.includes(domainFilter)) return false;
      if (rarityFilter !== 'all' && card.rarity !== rarityFilter) return false;
      if (typeFilter !== 'all' && card.type !== typeFilter) return false;

      const own = ownedMap[card.id];
      const totalOwned = own ? own.normal + own.foil : 0;
      if (ownFilter === 'owned' && totalOwned === 0) return false;
      if (ownFilter === 'missing' && totalOwned > 0) return false;
      if (ownFilter === 'foil' && (!own || own.foil === 0)) return false;

      if (query && !(liveIds && liveIds.has(card.id))) {
        const matches =
          card.name.toLowerCase().includes(query) ||
          card.id.toLowerCase().includes(query) ||
          card.set.toLowerCase().includes(query);
        if (!matches) return false;
      }

      return true;
    });
  });

  readonly visibleCards = computed<CollectionCatalogCard[]>(() =>
    this.filteredCards().slice(0, this.visibleLimit())
  );

  readonly hasMore = computed(
    () =>
      this.filteredCards().length > this.visibleLimit() ||
      (this.activeGame() === 'magic' && this.scryfallNextPage() !== null)
  );

  private readonly domainColors: Record<string, string> = {
    Fury: 'var(--dom-fury)', Red: 'var(--dom-fury)',
    Calm: 'var(--dom-calm)', Green: 'var(--dom-calm)',
    Mind: 'var(--dom-mind)', Blue: 'var(--dom-mind)',
    Body: 'var(--dom-body)', Chaos: 'var(--dom-chaos)', Order: 'var(--dom-order)',
    White: '#e8e2c8', Black: '#222', Colorless: '#9ca3af'
  };

  domainColor(domain: string): string {
    return this.domainColors[domain] ?? 'var(--text-muted)';
  }

  setActiveGame(game: CollectionGameId): void {
    if (this.activeGame() === game) return;
    this.cancelPendingScryfall();
    this.activeGame.set(game);
    this.previewCard.set(null);
    this.scryfallResults.set([]);
    this.scryfallNextPage.set(null);
    this.scryfallError.set(false);
    this.resetFilters();
  }

  setSetFilter(setName: string): void {
    this.selectedSet.set(setName);
    this.visibleLimit.set(PAGE_SIZE);
  }

  setDomainFilter(domain: string): void {
    this.selectedDomain.set(domain);
    this.visibleLimit.set(PAGE_SIZE);
  }

  setOwnershipFilter(filter: OwnershipFilter): void {
    this.ownershipFilter.set(filter);
    this.visibleLimit.set(PAGE_SIZE);
  }

  onRarityChange(event: Event): void {
    this.selectedRarity.set((event.target as HTMLSelectElement).value);
    this.visibleLimit.set(PAGE_SIZE);
  }

  onTypeChange(event: Event): void {
    this.selectedType.set((event.target as HTMLSelectElement).value);
    this.visibleLimit.set(PAGE_SIZE);
  }

  onSearch(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchQuery.set(value);
    this.scryfallError.set(false);
    this.visibleLimit.set(PAGE_SIZE);

    if (this.activeGame() === 'magic') {
      this.cancelPendingScryfall();
      const trimmed = value.trim();
      if (trimmed.length < 2) {
        this.scryfallResults.set([]);
        this.scryfallNextPage.set(null);
        return;
      }
      if (trimmed.length >= 3) {
        this.scryfallTimer = setTimeout(() => {
          void this.searchScryfall();
        }, 420);
      }
    }
  }

  loadMore(): void {
    const nextLimit = this.visibleLimit() + PAGE_SIZE;
    this.visibleLimit.set(nextLimit);
    if (
      this.activeGame() === 'magic' &&
      this.scryfallNextPage() &&
      nextLimit >= this.filteredCards().length
    ) {
      void this.loadMoreScryfall();
    }
  }

  resetFilters(): void {
    this.cancelPendingScryfall();
    this.selectedSet.set('all');
    this.selectedDomain.set('all');
    this.selectedRarity.set('all');
    this.selectedType.set('all');
    this.ownershipFilter.set('all');
    this.searchQuery.set('');
    this.scryfallResults.set([]);
    this.scryfallNextPage.set(null);
    this.scryfallError.set(false);
    this.visibleLimit.set(PAGE_SIZE);
  }

  onIncrement(card: CollectionCatalogCard, variant: 'normal' | 'foil'): void {
    const game = this.activeGame();
    const isCustom = game === 'magic' && !MAGIC_CATALOG.some((c) => c.id === card.id);
    this.collectionService.increment(card.id, variant, game, isCustom ? card : undefined);
  }

  onDecrement(card: CollectionCatalogCard, variant: 'normal' | 'foil'): void {
    this.collectionService.decrement(card.id, variant, this.activeGame());
  }

  /** Búsqueda en vivo en Scryfall mostrando TODAS las ediciones impresas de cada carta */
  async searchScryfall(): Promise<void> {
    const q = this.searchQuery().trim();
    if (this.activeGame() !== 'magic' || q.length < 2) return;

    this.cancelPendingScryfall();
    const controller = new AbortController();
    this.scryfallAbort = controller;

    this.scryfallLoading.set(true);
    this.scryfallError.set(false);
    try {
      const scopedQuery = /\bgame:/i.test(q) ? q : `${q} game:paper`;
      const url = `https://api.scryfall.com/cards/search?q=${encodeURIComponent(scopedQuery)}&unique=prints&order=released`;
      await this.fetchScryfallPage(url, controller.signal, false);
    } finally {
      if (this.scryfallAbort === controller) {
        this.scryfallAbort = null;
        this.scryfallLoading.set(false);
      }
    }
  }

  private async loadMoreScryfall(): Promise<void> {
    const nextUrl = this.scryfallNextPage();
    if (!nextUrl || this.scryfallLoading()) return;

    const controller = new AbortController();
    this.scryfallAbort = controller;
    this.scryfallLoading.set(true);
    try {
      await this.fetchScryfallPage(nextUrl, controller.signal, true);
    } finally {
      if (this.scryfallAbort === controller) {
        this.scryfallAbort = null;
        this.scryfallLoading.set(false);
      }
    }
  }

  private async fetchScryfallPage(url: string, signal: AbortSignal, append: boolean): Promise<void> {
    try {
      const resp = await fetch(url, { signal });
      if (!resp.ok) {
        if (!append) {
          this.scryfallResults.set([]);
          this.scryfallNextPage.set(null);
          this.scryfallError.set(true);
        }
        return;
      }
      const data = (await resp.json()) as {
        data?: Record<string, unknown>[];
        has_more?: boolean;
        next_page?: string;
      };
      const parsed = this.parseScryfallCards(data.data ?? []);

      if (append) {
        const existing = this.scryfallResults();
        const seen = new Set(existing.map((c) => c.id));
        this.scryfallResults.set([...existing, ...parsed.filter((c) => !seen.has(c.id))]);
      } else {
        this.scryfallResults.set(parsed);
      }
      this.scryfallNextPage.set(data.has_more && data.next_page ? data.next_page : null);
      if (!append && parsed.length === 0) {
        this.scryfallError.set(true);
      }
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      if (!append) {
        this.scryfallError.set(true);
      }
    }
  }

  private parseScryfallCards(items: Record<string, unknown>[]): CollectionCatalogCard[] {
    const parsed: CollectionCatalogCard[] = [];
    for (const raw of items) {
      const setCode = String(raw['set'] ?? 'MTG').toUpperCase();
      const num = String(raw['collector_number'] ?? '');
      const id = num ? `${setCode}-${num}` : String(raw['id'] ?? '').slice(0, 12);
      const name = String(raw['name'] ?? '');
      const set = String(raw['set_name'] ?? setCode);
      const typeLine = String(raw['type_line'] ?? '');
      const rarityRaw = String(raw['rarity'] ?? 'common');
      const rarity = rarityRaw.charAt(0).toUpperCase() + rarityRaw.slice(1);

      const imageUris = raw['image_uris'] as Record<string, string> | undefined;
      const faces = raw['card_faces'] as Array<{ image_uris?: Record<string, string>; colors?: string[] }> | undefined;
      const image = imageUris?.['normal'] ?? faces?.[0]?.image_uris?.['normal'] ?? '';
      if (!id || !name || !image) continue;

      const rawColors = (raw['colors'] as string[] | undefined) ?? faces?.[0]?.colors ?? [];
      const domains = rawColors.map((c) => MTG_COLOR_MAP[c]).filter(Boolean);
      const prices = (raw['prices'] as Record<string, string | null> | undefined) ?? {};
      const priceEur = Number(prices['eur'] ?? prices['usd'] ?? 0) || undefined;
      const foilPriceEur = Number(prices['eur_foil'] ?? prices['usd_foil'] ?? 0) || undefined;
      const purchaseUris = (raw['purchase_uris'] as Record<string, string> | undefined) ?? {};
      const finishes = raw['finishes'] as string[] | undefined;
      const hasFoil = finishes ? finishes.includes('foil') || finishes.includes('etched') : true;

      parsed.push({
        id,
        name,
        set,
        setCode,
        domains: domains.length > 0 ? domains : ['Colorless'],
        type: this.extractPrimaryType(typeLine),
        rarity,
        image,
        priceEur,
        foilPriceEur,
        cmUrl: purchaseUris['cardmarket'],
        hasFoil
      });
    }
    return parsed;
  }

  private cancelPendingScryfall(): void {
    if (this.scryfallTimer !== null) {
      clearTimeout(this.scryfallTimer);
      this.scryfallTimer = null;
    }
    if (this.scryfallAbort) {
      this.scryfallAbort.abort();
      this.scryfallAbort = null;
    }
  }

  openPreview(card: CollectionCatalogCard): void {
    this.previewCard.set(card);
  }

  closePreview(): void {
    this.previewCard.set(null);
  }

  openImportModal(): void {
    this.importError.set('');
    this.importProgress.set('');
    this.importModalOpen.set(true);
  }

  closeImportModal(): void {
    if (this.importing()) return;
    this.importModalOpen.set(false);
  }

  setImportMode(mode: 'merge' | 'replace'): void {
    this.importMode.set(mode);
  }

  async onImportCsvFile(event: Event): Promise<void> {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    inputEl.value = '';
    if (!file) return;

    this.importing.set(true);
    this.importError.set('');
    this.importProgress.set(this.langService.translate('collection.importParsing'));

    try {
      const rawText = await file.text();
      const parsed = parseMagicCollectionCsv(rawText);
      if (parsed.rows.length === 0) {
        this.importError.set(this.langService.translate('collection.importEmptyError'));
        return;
      }

      const catalogById = new Map<string, CollectionCatalogCard>();
      const catalogByName = new Map<string, CollectionCatalogCard>();
      for (const c of [...MAGIC_CATALOG, ...this.collectionService.getCustomCards('magic')]) {
        catalogById.set(c.id.toUpperCase(), c);
        const nk = normalizeRiftboundCardName(c.name);
        if (!catalogByName.has(nk)) catalogByName.set(nk, c);
      }

      const entries: Record<string, { normal: number; foil: number }> = {};
      const customCards: CollectionCatalogCard[] = [];
      const toResolve: ParsedMagicImportRow[] = [];

      const addEntry = (cardId: string, normal: number, foil: number) => {
        const prev = entries[cardId] ?? { normal: 0, foil: 0 };
        entries[cardId] = { normal: prev.normal + normal, foil: prev.foil + foil };
      };

      for (const row of parsed.rows) {
        const direct = row.id ? catalogById.get(row.id.toUpperCase()) : undefined;
        if (direct) {
          addEntry(direct.id, row.normal, row.foil);
          continue;
        }
        if (!row.setCode && !row.scryfallId) {
          const byName = catalogByName.get(normalizeRiftboundCardName(row.name));
          if (byName) {
            addEntry(byName.id, row.normal, row.foil);
            continue;
          }
        }
        toResolve.push(row);
      }

      // Resolver ediciones faltantes en Scryfall en lotes de 75 cartas
      for (let i = 0; i < toResolve.length; i += 75) {
        const batch = toResolve.slice(i, i + 75);
        this.importProgress.set(
          this.langService.translate('collection.importResolving', {
            done: Math.min(i + batch.length, toResolve.length),
            total: toResolve.length
          })
        );

        const identifiers = batch.map((r) => {
          if (r.scryfallId) return { id: r.scryfallId };
          if (r.setCode && r.collectorNumber) {
            return { set: r.setCode.toLowerCase(), collector_number: r.collectorNumber };
          }
          return { name: r.name };
        });

        try {
          const resp = await fetch('https://api.scryfall.com/cards/collection', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ identifiers })
          });

          const resolvedById = new Map<string, CollectionCatalogCard>();
          const resolvedByScry = new Map<string, CollectionCatalogCard>();
          const resolvedByName = new Map<string, CollectionCatalogCard>();

          if (resp.ok) {
            const payload = (await resp.json()) as { data?: Record<string, unknown>[] };
            const rawItems = payload.data ?? [];
            const cards = this.parseScryfallCards(rawItems);
            rawItems.forEach((raw, idx) => {
              const card = cards[idx];
              if (!card) return;
              resolvedById.set(card.id.toUpperCase(), card);
              const sid = String(raw['id'] ?? '').toLowerCase();
              if (sid) resolvedByScry.set(sid, card);
              const nk = normalizeRiftboundCardName(card.name);
              if (!resolvedByName.has(nk)) resolvedByName.set(nk, card);
            });
          }

          for (const row of batch) {
            const match =
              (row.scryfallId ? resolvedByScry.get(row.scryfallId.toLowerCase()) : undefined) ??
              (row.id ? resolvedById.get(row.id.toUpperCase()) : undefined) ??
              resolvedByName.get(normalizeRiftboundCardName(row.name)) ??
              catalogByName.get(normalizeRiftboundCardName(row.name));

            if (match) {
              if (!catalogById.has(match.id.toUpperCase())) {
                customCards.push(match);
                catalogById.set(match.id.toUpperCase(), match);
              }
              addEntry(match.id, row.normal, row.foil);
            }
          }
        } catch {
          // Si falla un lote de red, intentamos emparejar con el catálogo local por nombre
          for (const row of batch) {
            const fallback = catalogByName.get(normalizeRiftboundCardName(row.name));
            if (fallback) {
              addEntry(fallback.id, row.normal, row.foil);
            }
          }
        }
      }

      const result = this.collectionService.importEntries('magic', entries, customCards, this.importMode());
      if (result.uniqueCards === 0) {
        this.importError.set(this.langService.translate('collection.importEmptyError'));
        return;
      }

      this.importModalOpen.set(false);
      this.toastService.show('collection.importSuccess', 'info', 4500, {
        unique: result.uniqueCards,
        copies: result.totalCopies
      });
    } catch {
      this.importError.set(this.langService.translate('collection.importReadError'));
    } finally {
      this.importing.set(false);
      this.importProgress.set('');
    }
  }

  onExportCsv(): void {
    const game = this.activeGame();
    const csv = this.collectionService.exportCsv(this.activeCatalog(), game);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${game}-collection.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  private extractPrimaryType(typeLine: string): string {
    const tl = typeLine.toLowerCase();
    if (tl.includes('land') && !tl.includes('creature')) return 'Land';
    if (tl.includes('creature')) return 'Creature';
    if (tl.includes('planeswalker')) return 'Planeswalker';
    if (tl.includes('instant')) return 'Instant';
    if (tl.includes('sorcery')) return 'Sorcery';
    if (tl.includes('artifact')) return 'Artifact';
    if (tl.includes('enchantment')) return 'Enchantment';
    return 'Card';
  }
}
