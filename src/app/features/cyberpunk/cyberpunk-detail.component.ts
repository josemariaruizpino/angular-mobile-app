import { ChangeDetectionStrategy, Component, OnDestroy, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CyberpunkService } from '../../core/services/cyberpunk.service';
import { CyberpunkCardImagesService } from '../../core/services/cyberpunk-card-images.service';
import { CyberpunkCardEntry } from '../../core/models/cyberpunk.model';
import { CardComponent } from '../../shared/components/card/card.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { CyberpunkDecklistComponent } from './cyberpunk-decklist.component';
import { CyberpunkCardHoverDirective } from './cyberpunk-card-hover.directive';
import { CyberpunkCardPreviewComponent } from './cyberpunk-card-preview.component';
import { FavoriteButtonComponent } from '../../shared/components/favorite-button/favorite-button.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-cyberpunk-detail',
  standalone: true,
  imports: [
    RouterLink,
    CardComponent,
    IconComponent,
    CyberpunkDecklistComponent,
    CyberpunkCardHoverDirective,
    CyberpunkCardPreviewComponent,
    FavoriteButtonComponent,
    TranslatePipe
  ],
  templateUrl: './cyberpunk-detail.component.html',
  styleUrl: './cyberpunk-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CyberpunkDetailComponent implements OnDestroy {
  private readonly cyberpunkService = inject(CyberpunkService);
  private readonly cardImages = inject(CyberpunkCardImagesService);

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
  readonly activeSection = signal<'matchups' | 'decklist' | 'tips' | 'maybeboard'>('matchups');
  readonly selectedMatchupIndex = signal<number>(0);

  readonly deck = computed(() => this.cyberpunkService.getDeckBySlug(this.slug()));

  readonly mainDeckCount = computed(() => {
    const dl = this.deck()?.decklist;
    if (!dl) return 0;
    return this.sumCards(dl.units) + this.sumCards(dl.gears) + this.sumCards(dl.programs);
  });

  sumCards(cards: CyberpunkCardEntry[] | undefined): number {
    if (!cards) return 0;
    return cards.reduce((acc, c) => acc + c.quantity, 0);
  }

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

  setActiveSection(section: 'matchups' | 'decklist' | 'tips' | 'maybeboard'): void {
    this.cardImages.clear();
    this.activeSection.set(section);
  }

  ngOnDestroy(): void {
    this.cardImages.clear();
  }
}
