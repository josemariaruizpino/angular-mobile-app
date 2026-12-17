import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { MagicDecklist, MagicDecklistCard } from '../../core/models/sideboard.model';
import { MagicCardImagesService } from '../../core/services/magic-card-images.service';
import { DeckViewComponent, DeckViewGroup } from '../../shared/components/deck-view/deck-view.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-magic-decklist',
  standalone: true,
  imports: [DeckViewComponent, TranslatePipe],
  template: `
    <app-deck-view
      [heading]="'magic.decklistTitle' | t:{ name: deckName() }"
      [groups]="groups()"
      [copyText]="copyText()"
      [sourceUrl]="decklist().sourceUrl"
      [sourceName]="decklist().source || 'MTGGoldfish'"
      [event]="decklist().event"
      collectionGame="magic"
    >
      Main Deck ({{ mainDeckCount() }}) · {{ 'magic.groupLands' | t }} ({{ sumCards(decklist().lands) }}) · Sideboard ({{ sumCards(decklist().sideboard) }})
    </app-deck-view>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MagicDecklistComponent {
  private readonly cardImages = inject(MagicCardImagesService);

  readonly deckName = input.required<string>();
  readonly decklist = input.required<MagicDecklist>();

  readonly mainDeckCount = computed(() => {
    const dl = this.decklist();
    return (
      this.sumCards(dl.creatures) +
      this.sumCards(dl.planeswalkers) +
      this.sumCards(dl.instants) +
      this.sumCards(dl.sorceries) +
      this.sumCards(dl.artifacts) +
      this.sumCards(dl.enchantments) +
      this.sumCards(dl.lands)
    );
  });

  readonly groups = computed<DeckViewGroup[]>(() => {
    const dl = this.decklist();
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
    const dl = this.decklist();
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
