import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { LorcanaCardEntry, LorcanaDecklist } from '../../core/models/lorcana.model';
import { LorcanaCardImagesService } from '../../core/services/lorcana-card-images.service';
import { DeckViewComponent, DeckViewGroup } from '../../shared/components/deck-view/deck-view.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-lorcana-decklist',
  standalone: true,
  imports: [DeckViewComponent, TranslatePipe],
  template: `
    <app-deck-view
      [heading]="'riftbound.decklistTitle' | t:{ name: deckTitle() }"
      [groups]="groups()"
      [copyText]="copyText()"
      [sourceUrl]="decklistUrl()"
      [sourceName]="decklistSource() || 'Lorcana.gg'"
      [event]="eventBadge()"
    >
      Total ({{ totalCount() }}) · {{ 'lorcana.groupCharacters' | t }} ({{ sumCards(decklist().characters) }}) · {{ 'lorcana.groupActions' | t }} ({{ sumCards(decklist().actions) }}) · Items ({{ sumCards(decklist().items) }}) · Uninkables ({{ decklist().uninkableCount }})
    </app-deck-view>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LorcanaDecklistComponent {
  private readonly cardImages = inject(LorcanaCardImagesService);

  readonly deckTitle = input.required<string>();
  readonly decklist = input.required<LorcanaDecklist>();
  readonly decklistUrl = input<string | undefined>(undefined);
  readonly decklistSource = input<string | undefined>(undefined);
  readonly eventBadge = input<string | undefined>(undefined);

  readonly totalCount = computed(() => {
    const dl = this.decklist();
    return (
      this.sumCards(dl.characters) +
      this.sumCards(dl.actions) +
      this.sumCards(dl.items) +
      this.sumCards(dl.locations)
    );
  });

  private readonly inkTag = (card: LorcanaCardEntry) => (card.inkable === false ? 'Unink' : undefined);

  readonly groups = computed<DeckViewGroup[]>(() => {
    const dl = this.decklist();
    return [
      this.group('characters', { titleKey: 'lorcana.groupCharacters' }, dl.characters, this.inkTag),
      this.group('actions', { titleKey: 'lorcana.groupActions' }, dl.actions, this.inkTag),
      this.group('items', { title: 'Items' }, dl.items, this.inkTag),
      this.group('locations', { title: 'Locations' }, dl.locations, this.inkTag)
    ].filter((group) => group.entries.length > 0);
  });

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
    const dl = this.decklist();
    const all = [...dl.characters, ...dl.actions, ...dl.items, ...dl.locations];
    const text = all.map((c) => `${c.quantity} ${c.name}`).join('\n');
    return text;
  });

  sumCards(cards: LorcanaCardEntry[]): number {
    return cards.reduce((acc, c) => acc + c.quantity, 0);
  }
}
