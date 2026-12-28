import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslationKey } from '../../../core/data/translations';
import { CollectionCatalogCard, CollectionGameId } from '../../../core/models/collection.model';
import { CollectionService, normalizeRiftboundCardName } from '../../../core/services/collection.service';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { IconComponent } from '../icon/icon.component';
import { CARD_PREVIEW, CardPreviewHoverDirective } from '../matchups/card-preview';

export interface DeckViewEntry {
  name: string;
  quantity: number;
  tag?: string;
  image?: { url: string; orientation?: string };
}

export interface DeckViewGroup {
  id: string;
  titleKey?: TranslationKey;
  /** Nombre propio del grupo cuando no se traduce. */
  title?: string;
  copies: number;
  entries: DeckViewEntry[];
}

export interface DeckVersionOption {
  event: string;
  mainCount: number;
  sideCount: number;
  isPrimary?: boolean;
}

const RESULT_RE = /^(#\d+|\d{1,2}-\d{1,2}(-\d{1,2})?$)/;
const NON_PLAYER_RE = /^(Night City|Ajuste\b|Configuraci[oó]n\b|Curva\b|Gu[ií]a\b|Top Meta|Tech|Meta Tech)/i;

/** Lista de cartas en modo lista o visual. El resumen del mazo se proyecta en la cabecera. */
@Component({
  selector: 'app-deck-view',
  standalone: true,
  imports: [RouterLink, IconComponent, TranslatePipe, CardPreviewHoverDirective],
  templateUrl: './deck-view.component.html',
  styleUrl: './deck-view.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DeckViewComponent {
  private readonly preview = inject(CARD_PREVIEW);
  private readonly collectionService = inject(CollectionService);

  readonly heading = input.required<string>();
  readonly groups = input.required<DeckViewGroup[]>();
  readonly copyText = input.required<string>();
  readonly copyKey = input<TranslationKey>('common.copyList');
  readonly copiedKey = input<TranslationKey>('common.listCopied');
  readonly event = input<string | undefined>(undefined);
  readonly sourceUrl = input<string | undefined>(undefined);
  readonly sourceName = input<string | undefined>(undefined);
  /** Si se indica ('magic' | 'riftbound'), habilita el botón "Comparar con mi colección". */
  readonly collectionGame = input<CollectionGameId | null>(null);
  /** Versiones alternativas del mazo (torneos/jugadores) para elegir libremente. */
  readonly versionOptions = input<readonly DeckVersionOption[]>([]);
  readonly selectedVersionIndex = input<number>(0);
  readonly selectVersion = output<number>();

  readonly viewMode = signal<'list' | 'visual'>('list');
  readonly copied = signal(false);
  readonly compareMode = signal(false);
  readonly showVersions = signal(false);
  private readonly baseCatalog = signal<readonly CollectionCatalogCard[]>([]);

  readonly parsedVersions = computed(() =>
    this.versionOptions().map((opt, index) => {
      const [name, ...rest] = (opt.event || '').split(' · ');
      const result = rest.find((part) => RESULT_RE.test(part));
      const meta = rest.filter((part) => part !== result).join(' · ');
      return {
        index,
        name: name || 'MTGGoldfish',
        result,
        meta,
        mainCount: opt.mainCount,
        sideCount: opt.sideCount,
        isPrimary: !!opt.isPrimary
      };
    })
  );

  /** Origen de la lista actual: jugador/resultado en torneos, o etiqueta editorial/consenso. */
  readonly source = computed(() => {
    const ev = this.event();
    if (!ev) return null;
    const [name, ...rest] = ev.split(' · ');
    const result = rest.find((part) => RESULT_RE.test(part));
    const others = rest.filter((part) => part !== result && !/^\d{4}-\d{2}-\d{2}$/.test(part));
    const first = others[0] ?? null;
    const isEditorial =
      !result &&
      !!first &&
      (NON_PLAYER_RE.test(first) || others.some((part) => /^(Tech|Meta Tech)$/i.test(part)));
    return {
      name,
      result,
      player: isEditorial ? null : first,
      subtitle: isEditorial ? first : null
    };
  });

  toggleVersions(): void {
    this.showVersions.update((open) => !open);
  }

  onSelectVersion(index: number): void {
    this.preview.hide();
    this.showVersions.set(false);
    this.selectVersion.emit(index);
  }

  private readonly combinedCatalog = computed<readonly CollectionCatalogCard[]>(() => {
    const game = this.collectionGame();
    if (!game) return [];
    const custom = this.collectionService.getCustomCards(game);
    return custom.length > 0 ? [...custom, ...this.baseCatalog()] : this.baseCatalog();
  });

  readonly ownedByName = computed(() => {
    const game = this.collectionGame();
    if (!game) return new Map<string, number>();
    return this.collectionService.buildOwnedByNameMap(this.combinedCatalog(), game);
  });

  readonly marketByName = computed(() => {
    const game = this.collectionGame();
    if (!game) return new Map();
    return this.collectionService.buildCheapestMarketMap(this.combinedCatalog(), game);
  });

  readonly comparisonSummary = computed(() => {
    const ownedMap = this.ownedByName();
    const marketMap = this.marketByName();
    const requiredByName = new Map<string, number>();

    for (const group of this.groups()) {
      for (const c of group.entries) {
        const key = normalizeRiftboundCardName(c.name);
        requiredByName.set(key, (requiredByName.get(key) ?? 0) + c.quantity);
      }
    }

    let totalCopies = 0;
    let ownedCopies = 0;
    let missingCostEur = 0;
    for (const [key, req] of requiredByName.entries()) {
      totalCopies += req;
      const owned = Math.min(req, ownedMap.get(key) ?? 0);
      ownedCopies += owned;
      const missing = Math.max(0, req - owned);
      if (missing > 0) {
        const unitPrice = marketMap.get(key)?.priceEur;
        if (unitPrice) {
          missingCostEur += missing * unitPrice;
        }
      }
    }

    const missingCopies = Math.max(0, totalCopies - ownedCopies);
    const pct = totalCopies > 0 ? Math.round((ownedCopies / totalCopies) * 100) : 0;
    return {
      totalCopies,
      ownedCopies,
      missingCopies,
      pct,
      missingCostEur: Math.round(missingCostEur * 100) / 100
    };
  });

  setViewMode(mode: 'list' | 'visual'): void {
    this.preview.hide();
    this.viewMode.set(mode);
  }

  async toggleCompareCollection(): Promise<void> {
    const game = this.collectionGame();
    if (!game) return;
    if (this.compareMode()) {
      this.compareMode.set(false);
      return;
    }
    if (this.baseCatalog().length === 0) {
      if (game === 'magic') {
        const mod = await import('../../../core/data/magic-catalog.json');
        this.baseCatalog.set((mod.default ?? mod) as unknown as readonly CollectionCatalogCard[]);
      } else {
        const mod = await import('../../../core/data/riftbound-catalog.json');
        this.baseCatalog.set((mod.default ?? mod) as unknown as readonly CollectionCatalogCard[]);
      }
    }
    this.compareMode.set(true);
  }

  getOwnedCount(cardName: string): number {
    return this.ownedByName().get(normalizeRiftboundCardName(cardName)) ?? 0;
  }

  isCardOwned(cardName: string, requiredQty: number): boolean {
    return this.getOwnedCount(cardName) >= requiredQty;
  }

  getMissingCost(cardName: string, requiredQty: number): number | null {
    const missing = Math.max(0, requiredQty - this.getOwnedCount(cardName));
    if (missing === 0) return null;
    const unitPrice = this.marketByName().get(normalizeRiftboundCardName(cardName))?.priceEur;
    return unitPrice ? Math.round(missing * unitPrice * 100) / 100 : null;
  }

  getCardmarketUrl(cardName: string): string {
    const info = this.marketByName().get(normalizeRiftboundCardName(cardName));
    if (info?.cmUrl) return info.cmUrl;
    const cmGame = this.collectionGame() === 'magic' ? 'Magic' : 'Riftbound';
    return `https://www.cardmarket.com/en/${cmGame}/Products/Search?searchString=${encodeURIComponent(cardName)}`;
  }

  openCard(cardName: string): void {
    this.preview.pin(cardName);
  }

  copy(): void {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;

    navigator.clipboard.writeText(this.copyText()).then(() => {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    });
  }
}
