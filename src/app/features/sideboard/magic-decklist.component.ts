import { ChangeDetectionStrategy, Component, computed, effect, inject, input, linkedSignal, signal } from '@angular/core';
import { MagicDecklist, MagicDecklistCard } from '../../core/models/sideboard.model';
import { MagicCardImagesService } from '../../core/services/magic-card-images.service';
import { DeckVersionOption, DeckViewComponent, DeckViewGroup } from '../../shared/components/deck-view/deck-view.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

type MagicVariantsMap = Record<string, MagicDecklist[]>;

let variantsCachePromise: Promise<MagicVariantsMap> | null = null;

function loadMagicVariants(): Promise<MagicVariantsMap> {
  if (!variantsCachePromise) {
    variantsCachePromise = import('../../core/data/magic-decklist-variants.json')
      .then((m) => (m.default ?? m) as unknown as MagicVariantsMap)
      .catch(() => ({}));
  }
  return variantsCachePromise;
}

@Component({
  selector: 'app-magic-decklist',
  standalone: true,
  imports: [DeckViewComponent, TranslatePipe],
  template: `
    <app-deck-view
      [heading]="'magic.decklistTitle' | t:{ name: deckName() }"
      [groups]="groups()"
      [copyText]="copyText()"
      [sourceUrl]="activeDecklist().sourceUrl"
      [sourceName]="activeDecklist().source || 'MTGGoldfish'"
      [event]="activeDecklist().event"
      [versionOptions]="versionOptions()"
      [selectedVersionIndex]="selectedVersionIndex()"
      (selectVersion)="onSelectVersion($event)"
      collectionGame="magic"
    >
      Main Deck ({{ mainDeckCount() }}) · {{ 'magic.groupLands' | t }} ({{ sumCards(activeDecklist().lands) }}) · Sideboard ({{ sumCards(activeDecklist().sideboard) }})
    </app-deck-view>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MagicDecklistComponent {
  private readonly cardImages = inject(MagicCardImagesService);

  readonly slug = input.required<string>();
  readonly deckName = input.required<string>();
  readonly decklist = input.required<MagicDecklist>();

  private readonly extraVariants = signal<readonly MagicDecklist[]>([]);

  readonly selectedVersionIndex = linkedSignal<string, number>({
    source: this.slug,
    computation: () => 0
  });

  constructor() {
    effect(() => {
      const currentSlug = this.slug();
      this.extraVariants.set([]);
      void loadMagicVariants().then((all) => {
        if (this.slug() === currentSlug) {
          this.extraVariants.set(all[currentSlug] ?? []);
        }
      });
    });
  }

  readonly allVersions = computed<readonly MagicDecklist[]>(() => [
    this.decklist(),
    ...this.extraVariants()
  ]);

  readonly activeDecklist = computed<MagicDecklist>(
    () => this.allVersions()[this.selectedVersionIndex()] ?? this.decklist()
  );

  readonly versionOptions = computed<readonly DeckVersionOption[]>(() =>
    this.allVersions().map((dl, index) => ({
      event: dl.event || dl.source || 'MTGGoldfish',
      mainCount: this.countMain(dl),
      sideCount: this.sumCards(dl.sideboard),
      isPrimary: index === 0
    }))
  );

  readonly mainDeckCount = computed(() => this.countMain(this.activeDecklist()));

  readonly groups = computed<DeckViewGroup[]>(() => {
    const dl = this.activeDecklist();
    return [
      this.group('creatures', { titleKey: 'magic.groupCreatures' }, dl.creatures),
      this.group('planeswalkers', { titleKey: 'magic.groupPlaneswalkers' }, dl.planeswalkers),
      this.group('instants', { titleKey: 'magic.groupInstants' }, dl.instants),
      this.group('sorceries', { titleKey: 'magic.groupSorceries' }, dl.sorceries),
      this.group('artifacts', { titleKey: 'magic.groupArtifacts' }, dl.artifacts),
      this.group('enchantments', { titleKey: 'magic.groupEnchantments' }, dl.enchantments),
      this.group('lands', { titleKey: 'magic.groupLands' }, dl.lands),
      this.group('sideboard', { title: 'Sideboard' }, dl.sideboard)
    ].filter((group) => group.entries.length > 0);
  });

  onSelectVersion(index: number): void {
    this.selectedVersionIndex.set(index);
  }

  private countMain(dl: MagicDecklist): number {
    return (
      this.sumCards(dl.creatures) +
      this.sumCards(dl.planeswalkers) +
      this.sumCards(dl.instants) +
      this.sumCards(dl.sorceries) +
      this.sumCards(dl.artifacts) +
      this.sumCards(dl.enchantments) +
      this.sumCards(dl.lands)
    );
  }

  private group(
    id: string,
    title: Pick<DeckViewGroup, 'title' | 'titleKey'>,
    cards: readonly MagicDecklistCard[],
    tag?: (card: MagicDecklistCard) => string | undefined
  ): DeckViewGroup {
    return {
      id,
      ...title,
      copies: cards.reduce((total, card) => total + card.quantity, 0),
      entries: cards.map((card) => ({
        name: card.name,
        quantity: card.quantity,
        tag: tag?.(card),
        image: this.cardImages.getCardImage(card.name)
      }))
    };
  }

  readonly copyText = computed(() => {
    const dl = this.activeDecklist();
    const mainCards = [
      ...dl.creatures,
      ...dl.planeswalkers,
      ...dl.instants,
      ...dl.sorceries,
      ...dl.artifacts,
      ...dl.enchantments,
      ...dl.lands
    ];

    const lines = [
      ...mainCards.map((c) => `${c.quantity} ${c.name}`),
      '',
      'Sideboard',
      ...dl.sideboard.map((c) => `${c.quantity} ${c.name}`)
    ];
    return lines.join('\n').trim();
  });

  sumCards(cards: MagicDecklistCard[]): number {
    return cards.reduce((acc, c) => acc + c.quantity, 0);
  }
}
