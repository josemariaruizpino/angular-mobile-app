import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RiftboundService } from '../../core/services/riftbound.service';
import { CardComponent } from '../../shared/components/card/card.component';
import { IconComponent } from '../../shared/components/icon/icon.component';

@Component({
  selector: 'app-riftbound-detail',
  standalone: true,
  imports: [RouterLink, CardComponent, IconComponent],
  templateUrl: './riftbound-detail.component.html',
  styleUrl: './riftbound-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RiftboundDetailComponent {
  private readonly riftboundService = inject(RiftboundService);

  readonly slug = input.required<string>();

  constructor() {
    effect(() => {
      this.slug();
      this.selectedMatchupIndex.set(0);
      this.matchupQuery.set('');
      this.selectedDifficulty.set('all');
      this.activeSection.set('matchups');
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      }
    });
  }

  readonly matchupQuery = signal<string>('');
  readonly selectedDifficulty = signal<string>('all');
  readonly activeSection = signal<'matchups' | 'tips' | 'maybeboard'>('matchups');
  readonly selectedMatchupIndex = signal<number>(0);

  readonly deck = computed(() => this.riftboundService.getDeckBySlug(this.slug()));

  readonly filteredMatchups = computed(() => {
    const currentDeck = this.deck();
    if (!currentDeck) return [];
    const query = this.matchupQuery().toLowerCase().trim();
    const diff = this.selectedDifficulty();

    return currentDeck.matchups.filter((m) => {
      const matchesDiff = diff === 'all' || m.difficulty === diff;
      const matchesQuery =
        !query ||
        m.vsDeckName.toLowerCase().includes(query) ||
        m.inCards.some((c) => c.cardName.toLowerCase().includes(query)) ||
        m.outCards.some((c) => c.cardName.toLowerCase().includes(query));
      return matchesDiff && matchesQuery;
    });
  });

  readonly currentMatchup = computed(() => {
    const list = this.filteredMatchups();
    if (list.length === 0) return undefined;
    const index = Math.min(this.selectedMatchupIndex(), list.length - 1);
    return list[index];
  });

  selectMatchup(index: number): void {
    this.selectedMatchupIndex.set(index);
  }

  onMatchupSearch(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    this.matchupQuery.set(inputEl.value);
    this.selectedMatchupIndex.set(0);
  }

  setDifficultyFilter(diff: string): void {
    this.selectedDifficulty.set(diff);
    this.selectedMatchupIndex.set(0);
  }

  setActiveSection(section: 'matchups' | 'tips' | 'maybeboard'): void {
    this.activeSection.set(section);
  }
}
