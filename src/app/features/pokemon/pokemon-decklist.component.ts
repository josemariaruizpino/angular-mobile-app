import { ChangeDetectionStrategy, Component, computed, effect, inject, input, linkedSignal, signal } from '@angular/core';
import { PokemonCardEntry, PokemonDecklist } from '../../core/models/pokemon.model';
import { PokemonCardImagesService } from '../../core/services/pokemon-card-images.service';
import { DeckVersionOption, DeckViewComponent, DeckViewGroup } from '../../shared/components/deck-view/deck-view.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

interface PokemonDeckVariant {
  source: string;
  sourceUrl: string;
  event: string;
  decklist: PokemonDecklist;
}

type PokemonVariantsMap = Record<string, PokemonDeckVariant[]>;

let variantsCachePromise: Promise<PokemonVariantsMap> | null = null;

function loadPokemonVariants(): Promise<PokemonVariantsMap> {
  if (!variantsCachePromise) {
    variantsCachePromise = import('../../core/data/pokemon-decklist-variants.json')
      .then((m) => (m.default ?? m) as unknown as PokemonVariantsMap)
      .catch(() => ({}));
  }
  return variantsCachePromise;
}

@Component({
  selector: 'app-pokemon-decklist',
  standalone: true,
  imports: [DeckViewComponent, TranslatePipe],
  template: `
    <app-deck-view
      [heading]="'riftbound.decklistTitle' | t:{ name: deckTitle() }"
      [groups]="groups()"
      [copyText]="copyText()"
      [sourceUrl]="activeVersion().sourceUrl"
      [sourceName]="activeVersion().source || 'Limitless TCG'"
      [event]="activeVersion().event"
      [versionOptions]="versionOptions()"
      [selectedVersionIndex]="selectedVersionIndex()"
      (selectVersion)="onSelectVersion($event)"
      copyKey="common.copyPtcgl"
      copiedKey="common.ptcglCopied"
    >
      Total ({{ totalCount() }}) · Pokémon ({{ sumCards(activeDecklist().pokemon) }}) · {{ 'pokemon.groupTrainers' | t }} ({{ sumCards(activeDecklist().trainers) }}) · {{ 'pokemon.groupEnergy' | t }} ({{ sumCards(activeDecklist().energy) }})
    </app-deck-view>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PokemonDecklistComponent {
  private readonly cardImages = inject(PokemonCardImagesService);

  readonly slug = input.required<string>();
  readonly deckTitle = input.required<string>();
  readonly decklist = input.required<PokemonDecklist>();
  readonly decklistUrl = input<string | undefined>(undefined);
  readonly decklistSource = input<string | undefined>(undefined);
  readonly eventBadge = input<string | undefined>(undefined);

  private readonly extraVariants = signal<readonly PokemonDeckVariant[]>([]);

  readonly selectedVersionIndex = linkedSignal<string, number>({
    source: this.slug,
    computation: () => 0
  });

  constructor() {
    effect(() => {
      const currentSlug = this.slug();
      this.extraVariants.set([]);
      void loadPokemonVariants().then((all) => {
        if (this.slug() === currentSlug) {
          this.extraVariants.set(all[currentSlug] ?? []);
        }
      });
    });
  }

  readonly allVersions = computed<readonly PokemonDeckVariant[]>(() => [
    {
      source: this.decklistSource() || 'Limitless TCG',
      sourceUrl: this.decklistUrl() || '',
      event: this.eventBadge() || 'Limitless Standard',
      decklist: this.decklist()
    },
    ...this.extraVariants()
  ]);

  readonly activeVersion = computed<PokemonDeckVariant>(
    () => this.allVersions()[this.selectedVersionIndex()] ?? this.allVersions()[0]
  );

  readonly activeDecklist = computed<PokemonDecklist>(() => this.activeVersion().decklist);

  readonly versionOptions = computed<readonly DeckVersionOption[]>(() =>
    this.allVersions().map((v, index) => ({
      event: v.event,
      mainCount: this.countTotal(v.decklist),
      sideCount: 0,
      isPrimary: index === 0
    }))
  );

  readonly totalCount = computed(() => this.countTotal(this.activeDecklist()));

  private readonly setTag = (card: PokemonCardEntry) =>
    card.setCode ? `${card.setCode} ${card.cardNumber}` : undefined;

  readonly groups = computed<DeckViewGroup[]>(() => {
    const dl = this.activeDecklist();
    return [
      this.group('pokemon', { title: 'Pokémon' }, dl.pokemon, this.setTag),
      this.group('trainers', { titleKey: 'pokemon.groupTrainers' }, dl.trainers, this.setTag),
      this.group('energy', { titleKey: 'pokemon.groupEnergy' }, dl.energy, this.setTag)
    ].filter((group) => group.entries.length > 0);
  });

  onSelectVersion(index: number): void {
    this.selectedVersionIndex.set(index);
  }

  private countTotal(dl: PokemonDecklist): number {
    return this.sumCards(dl.pokemon) + this.sumCards(dl.trainers) + this.sumCards(dl.energy);
  }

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
    const dl = this.activeDecklist();
    const fmt = (c: PokemonCardEntry) =>
      c.setCode && c.cardNumber ? `${c.quantity} ${c.name} ${c.setCode} ${c.cardNumber}` : `${c.quantity} ${c.name}`;

    return [
      `Pokémon: ${this.sumCards(dl.pokemon)}`,
      ...dl.pokemon.map(fmt),
      '',
      `Trainer: ${this.sumCards(dl.trainers)}`,
      ...dl.trainers.map(fmt),
      '',
      `Energy: ${this.sumCards(dl.energy)}`,
      ...dl.energy.map(fmt)
    ].join('\n');
  });

  sumCards(cards: PokemonCardEntry[]): number {
    return cards.reduce((acc, c) => acc + c.quantity, 0);
  }
}
