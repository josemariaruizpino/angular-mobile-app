import { ChangeDetectionStrategy, Component, computed, effect, inject, input, linkedSignal, signal } from '@angular/core';
import { TranslationKey } from '../../core/data/translations';
import { DecklistCard, RiftboundDecklist } from '../../core/models/riftbound.model';
import { RiftboundCardImagesService } from '../../core/services/riftbound-card-images.service';
import {
  DeckVersionOption,
  DeckViewComponent,
  DeckViewGroup
} from '../../shared/components/deck-view/deck-view.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

interface RiftboundDeckVariant {
  source: string;
  sourceUrl: string;
  event: string;
  decklist: RiftboundDecklist;
}

type RiftboundVariantsMap = Record<string, RiftboundDeckVariant[]>;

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
  imports: [DeckViewComponent, TranslatePipe],
  templateUrl: './riftbound-decklist.component.html',
  styleUrl: './riftbound-decklist.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RiftboundDecklistComponent {
  private readonly cardImages = inject(RiftboundCardImagesService);

  readonly slug = input.required<string>();
  readonly champion = input.required<string>();
  readonly decklist = input.required<RiftboundDecklist>();
  readonly decklistUrl = input<string | undefined>(undefined);
  readonly decklistSource = input<string | undefined>(undefined);
  readonly decklistEvent = input<string | undefined>(undefined);

  private readonly extraVariants = signal<readonly RiftboundDeckVariant[]>([]);

  readonly selectedVersionIndex = linkedSignal<string, number>({
    source: this.slug,
    computation: () => 0
  });

  constructor() {
    effect(() => {
      const currentSlug = this.slug();
      this.extraVariants.set([]);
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

  readonly versionOptions = computed<readonly DeckVersionOption[]>(() =>
    this.allVersions().map((v, index) => ({
      event: v.event || v.source || 'Riftwatch',
      mainCount:
        this.sumCards(v.decklist.units) +
        this.sumCards(v.decklist.spells) +
        this.sumCards(v.decklist.gears),
      sideCount: this.sumCards(v.decklist.sideboard),
      isPrimary: index === 0
    }))
  );

  readonly mainDeckCount = computed(() => {
    const dl = this.activeDecklist();
    return this.sumCards(dl.units) + this.sumCards(dl.spells) + this.sumCards(dl.gears);
  });

  /** Un único modelo de grupos para las vistas de lista y visual. */
  readonly groups = computed<DeckViewGroup[]>(() => {
    const dl = this.activeDecklist();
    const group = (
      id: string,
      titleKey: TranslationKey,
      cards: readonly (DecklistCard & { tag?: string })[]
    ): DeckViewGroup => ({
      id,
      titleKey,
      copies: this.sumCards(cards),
      entries: cards.map((card) => ({
        name: card.name,
        quantity: card.quantity,
        tag: card.tag,
        image: this.cardImages.getCardImage(card.name)
      }))
    });

    return [
      group('leaders', 'riftbound.groupLegendChamp', [
        { name: dl.legend, quantity: 1, tag: 'Legend' },
        { name: dl.champion, quantity: 1, tag: 'Champion' }
      ]),
      group('units', 'riftbound.groupUnits', dl.units),
      group('spells', 'riftbound.groupSpells', dl.spells),
      group('gears', 'riftbound.groupGears', dl.gears),
      group('battlefields', 'riftbound.battlefields', dl.battlefields),
      group('runes', 'riftbound.runes', dl.runes),
      group('sideboard', 'riftbound.groupSideboard', dl.sideboard)
    ].filter((g) => g.entries.length > 0);
  });

  readonly copyText = computed(() => {
    const dl = this.activeDecklist();
    const formatGroup = (title: string, cards: readonly DecklistCard[]) =>
      cards.length > 0 ? [`${title}:`, ...cards.map((c) => `${c.quantity} ${c.name}`), ''] : [];

    return [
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
  });

  onSelectVersion(index: number): void {
    this.selectedVersionIndex.set(index);
  }

  sumCards(cards: readonly DecklistCard[]): number {
    return cards.reduce((acc, c) => acc + c.quantity, 0);
  }
}
