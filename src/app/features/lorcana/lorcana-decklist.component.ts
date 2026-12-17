import { ChangeDetectionStrategy, Component, computed, effect, inject, input, linkedSignal, signal } from '@angular/core';
import { LorcanaCardEntry, LorcanaDecklist } from '../../core/models/lorcana.model';
import { LorcanaCardImagesService } from '../../core/services/lorcana-card-images.service';
import { DeckVersionOption, DeckViewComponent, DeckViewGroup } from '../../shared/components/deck-view/deck-view.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

interface LorcanaDeckVariant {
  source: string;
  sourceUrl: string;
  event: string;
  decklist: LorcanaDecklist;
}

type LorcanaVariantsMap = Record<string, LorcanaDeckVariant[]>;

let variantsCachePromise: Promise<LorcanaVariantsMap> | null = null;

function loadLorcanaVariants(): Promise<LorcanaVariantsMap> {
  if (!variantsCachePromise) {
    variantsCachePromise = import('../../core/data/lorcana-decklist-variants.json')
      .then((m) => (m.default ?? m) as unknown as LorcanaVariantsMap)
      .catch(() => ({}));
  }
  return variantsCachePromise;
}

@Component({
  selector: 'app-lorcana-decklist',
  standalone: true,
  imports: [DeckViewComponent, TranslatePipe],
  template: `
    <app-deck-view
      [heading]="'riftbound.decklistTitle' | t:{ name: deckTitle() }"
      [groups]="groups()"
      [copyText]="copyText()"
      [sourceUrl]="activeVersion().sourceUrl"
      [sourceName]="activeVersion().source || 'Lorcana.gg'"
      [event]="activeVersion().event"
      [versionOptions]="versionOptions()"
      [selectedVersionIndex]="selectedVersionIndex()"
      (selectVersion)="onSelectVersion($event)"
    >
      Total ({{ totalCount() }}) · {{ 'lorcana.groupCharacters' | t }} ({{ sumCards(activeDecklist().characters) }}) · {{ 'lorcana.groupActions' | t }} ({{ sumCards(activeDecklist().actions) }}) · Items ({{ sumCards(activeDecklist().items) }}) · Uninkables ({{ activeDecklist().uninkableCount }})
    </app-deck-view>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LorcanaDecklistComponent {
  private readonly cardImages = inject(LorcanaCardImagesService);

  readonly slug = input.required<string>();
  readonly deckTitle = input.required<string>();
  readonly decklist = input.required<LorcanaDecklist>();
  readonly decklistUrl = input<string | undefined>(undefined);
  readonly decklistSource = input<string | undefined>(undefined);
  readonly eventBadge = input<string | undefined>(undefined);

  private readonly extraVariants = signal<readonly LorcanaDeckVariant[]>([]);

  readonly selectedVersionIndex = linkedSignal<string, number>({
    source: this.slug,
    computation: () => 0
  });

  constructor() {
    effect(() => {
      const currentSlug = this.slug();
      this.extraVariants.set([]);
      void loadLorcanaVariants().then((all) => {
        if (this.slug() === currentSlug) {
          this.extraVariants.set(all[currentSlug] ?? []);
        }
      });
    });
  }

  readonly allVersions = computed<readonly LorcanaDeckVariant[]>(() => [
    {
      source: this.decklistSource() || 'Lorcana.gg',
      sourceUrl: this.decklistUrl() || '',
      event: this.eventBadge() || 'Core Constructed',
      decklist: this.decklist()
    },
    ...this.extraVariants()
  ]);

  readonly activeVersion = computed<LorcanaDeckVariant>(
    () => this.allVersions()[this.selectedVersionIndex()] ?? this.allVersions()[0]
  );

  readonly activeDecklist = computed<LorcanaDecklist>(() => this.activeVersion().decklist);

  readonly versionOptions = computed<readonly DeckVersionOption[]>(() =>
    this.allVersions().map((v, index) => ({
      event: v.event,
      mainCount: this.countTotal(v.decklist),
      sideCount: 0,
      isPrimary: index === 0
    }))
  );

  readonly totalCount = computed(() => this.countTotal(this.activeDecklist()));

  private readonly inkTag = (card: LorcanaCardEntry) => (card.inkable === false ? 'Unink' : undefined);

  readonly groups = computed<DeckViewGroup[]>(() => {
    const dl = this.activeDecklist();
    return [
      this.group('characters', { titleKey: 'lorcana.groupCharacters' }, dl.characters, this.inkTag),
      this.group('actions', { titleKey: 'lorcana.groupActions' }, dl.actions, this.inkTag),
      this.group('items', { title: 'Items' }, dl.items, this.inkTag),
      this.group('locations', { title: 'Locations' }, dl.locations, this.inkTag)
    ].filter((group) => group.entries.length > 0);
  });

  onSelectVersion(index: number): void {
    this.selectedVersionIndex.set(index);
  }

  private countTotal(dl: LorcanaDecklist): number {
    return (
      this.sumCards(dl.characters) +
      this.sumCards(dl.actions) +
      this.sumCards(dl.items) +
      this.sumCards(dl.locations)
    );
  }

  private group(
    id: string,
    title: Pick<DeckViewGroup, 'title' | 'titleKey'>,
    cards: readonly LorcanaCardEntry[],
    tag?: (card: LorcanaCardEntry) => string | undefined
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
    const all = [...dl.characters, ...dl.actions, ...dl.items, ...dl.locations];
    return all.map((c) => `${c.quantity} ${c.name}`).join('\n');
  });

  sumCards(cards: LorcanaCardEntry[]): number {
    return cards.reduce((acc, c) => acc + c.quantity, 0);
  }
}
