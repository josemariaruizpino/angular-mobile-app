import {
  ChangeDetectionStrategy,
  Component,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  linkedSignal
} from '@angular/core';
import { TranslationKey } from '../../../core/data/translations';
import { MatchupPlan } from '../../../core/models/sideboard.model';
import { IconComponent } from '../icon/icon.component';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { CardPreviewHoverDirective } from './card-preview';
import { splitDeckName } from './deck-name';

type Difficulty = MatchupPlan['difficulty'];

const DIFFICULTY_KEYS: Record<Difficulty, TranslationKey> = {
  favorable: 'common.favorable',
  even: 'common.even',
  unfavorable: 'common.unfavorable'
};

@Component({
  selector: 'app-matchups',
  standalone: true,
  imports: [IconComponent, TranslatePipe, CardPreviewHoverDirective],
  templateUrl: './matchups.component.html',
  styleUrl: './matchups.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MatchupsComponent {
  private readonly injector = inject(Injector);

  readonly deckId = input.required<string>();
  readonly matchups = input.required<MatchupPlan[]>();
  readonly searchKey = input<TranslationKey>('riftbound.searchMatchup');
  readonly inTitleKey = input<TranslationKey>('common.in');
  readonly outTitleKey = input<TranslationKey>('common.out');
  /** Cambios de banquillo (+2 / −2). Si no, son cantidades de referencia (2×). */
  readonly swaps = input(true);

  readonly difficultyKeys = DIFFICULTY_KEYS;
  readonly verdictKeys: Record<Difficulty, TranslationKey> = {
    favorable: 'common.verdict.favorable',
    even: 'common.verdict.even',
    unfavorable: 'common.verdict.unfavorable'
  };
  readonly difficulties: readonly Difficulty[] = ['favorable', 'even', 'unfavorable'];

  /* Se reinician al cambiar de leyenda */
  readonly query = linkedSignal({ source: this.deckId, computation: () => '' });
  readonly difficulty = linkedSignal<string, Difficulty | 'all'>({
    source: this.deckId,
    computation: () => 'all'
  });
  readonly openRival = linkedSignal<string, string | null>({
    source: this.deckId,
    computation: () => null
  });

  readonly counts = computed(() => {
    const counts: Record<Difficulty, number> = { favorable: 0, even: 0, unfavorable: 0 };
    for (const m of this.matchups()) counts[m.difficulty]++;
    return counts;
  });

  readonly rows = computed(() => {
    const query = this.query().toLowerCase().trim();
    const difficulty = this.difficulty();
    const swaps = this.swaps();
    const inTitle = this.inTitleKey();
    const outTitle = this.outTitleKey();

    return this.matchups()
      .filter(
        (m) =>
          (difficulty === 'all' || m.difficulty === difficulty) &&
          (!query ||
            m.vsDeckName.toLowerCase().includes(query) ||
            [...m.inCards, ...m.outCards].some((c) => c.cardName.toLowerCase().includes(query)))
      )
      .map((plan) => ({
        plan,
        ...splitDeckName(plan.vsDeckName),
        changes: [
          { id: 'in', titleKey: inTitle, sign: '+', cards: plan.inCards },
          { id: 'out', titleKey: outTitle, sign: '−', cards: plan.outCards }
        ].map((change) => ({
          ...change,
          cards: change.cards.map((card) => ({
            ...card,
            label: swaps ? `${change.sign}${card.quantity}` : `${card.quantity}×`
          }))
        }))
      }));
  });

  onSearch(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  toggle(rival: string, header: HTMLElement): void {
    const opening = this.openRival() !== rival;
    this.openRival.set(opening ? rival : null);
    if (opening) {
      // Sube el rival elegido para que su plan quede a la vista sin hacer scroll.
      afterNextRender(() => header.scrollIntoView({ block: 'start' }), { injector: this.injector });
    }
  }
}
