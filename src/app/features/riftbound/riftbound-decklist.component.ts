import { ChangeDetectionStrategy, Component, computed, effect, inject, input, linkedSignal, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslationKey } from '../../core/data/translations';
import { RiftboundCatalogCard } from '../../core/models/collection.model';
import { DecklistCard, RiftboundDecklist } from '../../core/models/riftbound.model';
import { CollectionService, normalizeRiftboundCardName } from '../../core/services/collection.service';
import { RiftboundCardImage, RiftboundCardImagesService } from '../../core/services/riftbound-card-images.service';
import { DeckEventComponent } from '../../shared/components/deck-event/deck-event.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';
import { RiftboundCardHoverDirective } from './riftbound-card-hover.directive';

interface DeckEntry {
  name: string;
  quantity: number;
  role?: 'Legend' | 'Champion';
  image?: RiftboundCardImage;
}

interface DeckGroup {
  id: string;
  titleKey: TranslationKey;
  copies: number;
  entries: DeckEntry[];
}

interface RiftboundDeckVariant {
  source: string;
  sourceUrl: string;
  event: string;
  decklist: RiftboundDecklist;
}

type RiftboundVariantsMap = Record<string, RiftboundDeckVariant[]>;

const RESULT_RE = /^(#\d+|\d{1,2}-\d{1,2}(-\d{1,2})?$)/;

let variantsCachePromise: Promise<RiftboundVariantsMap> | null = null;

function loadRiftboundVariants(): Promise<RiftboundVariantsMap> {
  if (!variantsCachePromise) {
    variantsCachePromise = import('../../core/data/riftbound-decklist-variants.json')
      .then((m) => (m.default ?? m) as unknown as RiftboundVariantsMap)
      .catch(() => ({}));
  }
  return variantsCachePromise;
}

@Component({
  selector: 'app-riftbound-decklist',
  standalone: true,
  imports: [DeckEventComponent, RouterLink, IconComponent, RiftboundCardHoverDirective, TranslatePipe],
  templateUrl: './riftbound-decklist.component.html',
  styleUrl: './riftbound-decklist.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RiftboundDecklistComponent {
  private readonly cardImages = inject(RiftboundCardImagesService);
  private readonly collectionService = inject(CollectionService);

  readonly slug = input.required<string>();
  readonly champion = input.required<string>();
  readonly decklist = input.required<RiftboundDecklist>();
  readonly decklistUrl = input<string | undefined>(undefined);
  readonly decklistSource = input<string | undefined>(undefined);
  readonly decklistEvent = input<string | undefined>(undefined);

  readonly viewMode = signal<'list' | 'visual'>('list');
  readonly copiedList = signal<boolean>(false);
  readonly compareMode = signal<boolean>(false);
  readonly showVersions = signal<boolean>(false);
  private readonly catalog = signal<readonly RiftboundCatalogCard[]>([]);
  private readonly extraVariants = signal<readonly RiftboundDeckVariant[]>([]);

  readonly selectedVersionIndex = linkedSignal<string, number>({
    source: this.slug,
    computation: () => 0
  });

  constructor() {
    effect(() => {
      const currentSlug = this.slug();
      this.extraVariants.set([]);
      this.showVersions.set(false);
      void loadRiftboundVariants().then((all) => {
        if (this.slug() === currentSlug) {
          this.extraVariants.set(all[currentSlug] ?? []);
        }
      });
    });
  }

  readonly allVersions = computed<readonly RiftboundDeckVariant[]>(() => [
    {
      source: this.decklistSource() || 'Riftwatch',
      sourceUrl: this.decklistUrl() || '',
      event: this.decklistEvent() || 'Riftwatch Tournament',
      decklist: this.decklist()
    },
    ...this.extraVariants()
  ]);

  readonly activeVersion = computed<RiftboundDeckVariant>(
    () => this.allVersions()[this.selectedVersionIndex()] ?? this.allVersions()[0]
  );

  readonly activeDecklist = computed<RiftboundDecklist>(() => this.activeVersion().decklist);

  readonly parsedVersions = computed(() =>
    this.allVersions().map((v, index) => {
      const [name, ...rest] = (v.event || '').split(' · ');
      const result = rest.find((part) => RESULT_RE.test(part));
      const meta = rest.filter((part) => part !== result).join(' · ');
      const mainCount =
        this.sumCards(v.decklist.units) +
        this.sumCards(v.decklist.spells) +
        this.sumCards(v.decklist.gears);
      return {
        index,
        name: name || v.source || 'Riftwatch',
        result,
        meta,
        mainCount,
        sideCount: this.sumCards(v.decklist.sideboard),
        isPrimary: index === 0
      };
    })
  );

  readonly ownedByName = computed(() =>
    this.collectionService.buildOwnedByNameMap(this.catalog())
  );

  readonly marketByName = computed(() =>
    this.collectionService.buildCheapestMarketMap(this.catalog())
  );

  readonly comparisonSummary = computed(() => {
    const dl = this.activeDecklist();
    const ownedMap = this.ownedByName();
    const marketMap = this.marketByName();
    const requiredByName = new Map<string, number>();

    const add = (name: string, qty: number) => {
      const key = normalizeRiftboundCardName(name);
      requiredByName.set(key, (requiredByName.get(key) ?? 0) + qty);
    };

    add(dl.legend, 1);
    add(dl.champion, 1);
    for (const group of [dl.units, dl.spells, dl.gears, dl.battlefields, dl.runes, dl.sideboard]) {
      for (const c of group) add(c.name, c.quantity);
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

  readonly mainDeckCount = computed(() => {
    const dl = this.activeDecklist();
    return this.sumCards(dl.units) + this.sumCards(dl.spells) + this.sumCards(dl.gears);
  });

  /** Un único modelo de grupos para las vistas de lista y visual. */
  readonly groups = computed<DeckGroup[]>(() => {
    const dl = this.activeDecklist();
    const group = (id: string, titleKey: TranslationKey, cards: readonly (DecklistCard & Pick<DeckEntry, 'role'>)[]): DeckGroup => ({
      id,
      titleKey,
      copies: this.sumCards(cards),
      entries: cards.map((card) => ({ ...card, image: this.cardImages.getCardImage(card.name) }))
    });

    return [
      group('leaders', 'riftbound.groupLegendChamp', [
        { name: dl.legend, quantity: 1, role: 'Legend' },
        { name: dl.champion, quantity: 1, role: 'Champion' }
      ]),
      group('units', 'riftbound.groupUnits', dl.units),
      group('spells', 'riftbound.groupSpells', dl.spells),
      group('gears', 'riftbound.groupGears', dl.gears),
      group('battlefields', 'riftbound.battlefields', dl.battlefields),
      group('runes', 'riftbound.runes', dl.runes),
      group('sideboard', 'riftbound.groupSideboard', dl.sideboard)
    ].filter((g) => g.entries.length > 0);
  });

  toggleVersions(): void {
    this.showVersions.update((open) => !open);
  }

  onSelectVersion(index: number): void {
    this.cardImages.clear();
    this.selectedVersionIndex.set(index);
  }

  setViewMode(mode: 'list' | 'visual'): void {
    this.cardImages.clear();
    this.viewMode.set(mode);
  }

  async toggleCompareCollection(): Promise<void> {
    if (this.compareMode()) {
      this.compareMode.set(false);
      return;
    }
    if (this.catalog().length === 0) {
      const mod = await import('../../core/data/riftbound-catalog.json');
      this.catalog.set((mod.default ?? mod) as unknown as readonly RiftboundCatalogCard[]);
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
    return `https://www.cardmarket.com/en/Riftbound/Products/Search?searchString=${encodeURIComponent(cardName)}`;
  }

  openCard(cardName: string): void {
    this.cardImages.pinPreview(cardName);
  }

  sumCards(cards: readonly DecklistCard[]): number {
    return cards.reduce((acc, c) => acc + c.quantity, 0);
  }

  copyDecklist(): void {
    const dl = this.activeDecklist();
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;

    const formatGroup = (title: string, cards: DecklistCard[]) =>
      cards.length > 0 ? [`${title}:`, ...cards.map((c) => `${c.quantity} ${c.name}`), ''] : [];

    const text = [
      'Legend:',
      `1 ${dl.legend}`,
      '',
      'Champion:',
      `1 ${dl.champion}`,
      '',
      ...formatGroup('Units', dl.units),
      ...formatGroup('Spells', dl.spells),
      ...formatGroup('Gear', dl.gears),
      ...formatGroup('Battlefields', dl.battlefields),
      ...formatGroup('Runes', dl.runes),
      ...formatGroup('Sideboard', dl.sideboard)
    ]
      .join('\n')
      .trim();

    navigator.clipboard.writeText(text).then(() => {
      this.copiedList.set(true);
      setTimeout(() => this.copiedList.set(false), 2000);
    });
  }
}
