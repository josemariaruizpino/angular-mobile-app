import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { PokemonCardEntry, PokemonDecklist } from '../../core/models/pokemon.model';
import { PokemonCardImagesService } from '../../core/services/pokemon-card-images.service';
import { DeckViewComponent, DeckViewGroup } from '../../shared/components/deck-view/deck-view.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-pokemon-decklist',
  standalone: true,
  imports: [DeckViewComponent, TranslatePipe],
  template: `
    <app-deck-view
      [heading]="'riftbound.decklistTitle' | t:{ name: deckTitle() }"
      [groups]="groups()"
      [copyText]="copyText()"
      [sourceUrl]="decklistUrl()"
      [sourceName]="decklistSource() || 'Limitless TCG'"
      [event]="eventBadge()"
      copyKey="common.copyPtcgl"
      copiedKey="common.ptcglCopied"
    >
      Total ({{ totalCount() }}) · Pokémon ({{ sumCards(decklist().pokemon) }}) · {{ 'pokemon.groupTrainers' | t }} ({{ sumCards(decklist().trainers) }}) · {{ 'pokemon.groupEnergy' | t }} ({{ sumCards(decklist().energy) }})
    </app-deck-view>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PokemonDecklistComponent {
  private readonly cardImages = inject(PokemonCardImagesService);

  readonly deckTitle = input.required<string>();
  readonly decklist = input.required<PokemonDecklist>();
  readonly decklistUrl = input<string | undefined>(undefined);
  readonly decklistSource = input<string | undefined>(undefined);
  readonly eventBadge = input<string | undefined>(undefined);

  readonly totalCount = computed(() => {
    const dl = this.decklist();
    return this.sumCards(dl.pokemon) + this.sumCards(dl.trainers) + this.sumCards(dl.energy);
  });

  private readonly setTag = (card: PokemonCardEntry) =>
    card.setCode ? `${card.setCode} ${card.cardNumber}` : undefined;

  readonly groups = computed<DeckViewGroup[]>(() => {
    const dl = this.decklist();
    return [
      this.group('pokemon', { title: 'Pokémon' }, dl.pokemon, this.setTag),
      this.group('trainers', { titleKey: 'pokemon.groupTrainers' }, dl.trainers, this.setTag),
      this.group('energy', { titleKey: 'pokemon.groupEnergy' }, dl.energy, this.setTag)
    ].filter((group) => group.entries.length > 0);
  });

  private group(
    id: string,
    title: Pick<DeckViewGroup, 'title' | 'titleKey'>,
    cards: readonly PokemonCardEntry[],
    tag?: (card: PokemonCardEntry) => string | undefined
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
    const fmt = (c: PokemonCardEntry) =>
      c.setCode && c.cardNumber ? `${c.quantity} ${c.name} ${c.setCode} ${c.cardNumber}` : `${c.quantity} ${c.name}`;

    const text = [
      `Pokémon: ${this.sumCards(dl.pokemon)}`,
      ...dl.pokemon.map(fmt),
      '',
      `Trainer: ${this.sumCards(dl.trainers)}`,
      ...dl.trainers.map(fmt),
      '',
      `Energy: ${this.sumCards(dl.energy)}`,
      ...dl.energy.map(fmt)
    ].join('\n');
    return text;
  });

  sumCards(cards: PokemonCardEntry[]): number {
    return cards.reduce((acc, c) => acc + c.quantity, 0);
  }
}
