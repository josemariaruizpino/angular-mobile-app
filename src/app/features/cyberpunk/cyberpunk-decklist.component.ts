import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { CyberpunkCardEntry, CyberpunkDecklist } from '../../core/models/cyberpunk.model';
import { CyberpunkCardImagesService } from '../../core/services/cyberpunk-card-images.service';
import { DeckViewComponent, DeckViewGroup } from '../../shared/components/deck-view/deck-view.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-cyberpunk-decklist',
  standalone: true,
  imports: [DeckViewComponent, TranslatePipe],
  template: `
    <app-deck-view
      [heading]="'riftbound.decklistTitle' | t:{ name: deckTitle() }"
      [groups]="groups()"
      [copyText]="copyText()"
      [sourceUrl]="decklistUrl()"
      [sourceName]="decklistSource() || 'Ripperdeck'"
    >
      Legends ({{ decklist().legends.length }}) · Main Deck ({{ mainDeckCount() }}) · Sideboard ({{ sumCards(decklist().sideboard) }})
    </app-deck-view>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CyberpunkDecklistComponent {
  private readonly cardImages = inject(CyberpunkCardImagesService);

  readonly deckTitle = input.required<string>();
  readonly decklist = input.required<CyberpunkDecklist>();
  readonly decklistUrl = input<string | undefined>(undefined);
  readonly decklistSource = input<string | undefined>(undefined);

  readonly mainDeckCount = computed(() => {
    const dl = this.decklist();
    return this.sumCards(dl.units) + this.sumCards(dl.gears) + this.sumCards(dl.programs);
  });

  readonly groups = computed<DeckViewGroup[]>(() => {
    const dl = this.decklist();
    return [
      this.group('legends', { titleKey: 'cyberpunk.groupCrew' }, dl.legends.map((name) => ({ name, quantity: 1 })), () => 'Legend'),
      this.group('units', { title: 'Units' }, dl.units),
      this.group('gears', { title: 'Gear / Cyberware' }, dl.gears),
      this.group('programs', { title: 'Programs / Quickhacks' }, dl.programs),
      this.group('sideboard', { titleKey: 'cyberpunk.groupSideboard' }, dl.sideboard)
    ].filter((group) => group.entries.length > 0);
  });

  private group(
    id: string,
    title: Pick<DeckViewGroup, 'title' | 'titleKey'>,
    cards: readonly CyberpunkCardEntry[],
    tag?: (card: CyberpunkCardEntry) => string | undefined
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
    const formatGroup = (title: string, cards: CyberpunkCardEntry[]) =>
      cards.length > 0 ? [`${title}:`, ...cards.map((c) => `${c.quantity} ${c.name}`), ''] : [];

    const text = [
      'Legends:',
      ...dl.legends.map((l) => `1 ${l}`),
      '',
      ...formatGroup('Units', dl.units),
      ...formatGroup('Gear', dl.gears),
      ...formatGroup('Programs', dl.programs),
      ...formatGroup('Sideboard', dl.sideboard)
    ]
      .join('\n')
      .trim();
    return text;
  });

  sumCards(cards: CyberpunkCardEntry[]): number {
    return cards.reduce((acc, c) => acc + c.quantity, 0);
  }
}
