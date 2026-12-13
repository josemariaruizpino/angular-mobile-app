import { ChangeDetectionStrategy, Component, OnDestroy, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import MAGIC_DECKLISTS_RAW from '../../core/data/magic-decklists.json';
import { MagicDecklist } from '../../core/models/sideboard.model';
import { MagicCardImagesService } from '../../core/services/magic-card-images.service';
import { SideboardService } from '../../core/services/sideboard.service';
import { CardComponent } from '../../shared/components/card/card.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { FavoriteButtonComponent } from '../../shared/components/favorite-button/favorite-button.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';
import { MagicDecklistComponent } from './magic-decklist.component';
import { MagicCardPreviewComponent } from './magic-card-preview.component';

const MAGIC_DECKLISTS = MAGIC_DECKLISTS_RAW as Record<string, MagicDecklist>;

@Component({
  selector: 'app-sideboard-detail',
  standalone: true,
  imports: [
    RouterLink,
    CardComponent,
    IconComponent,
    FavoriteButtonComponent,
    MagicDecklistComponent,
    MagicCardPreviewComponent,
    TranslatePipe
  ],
  templateUrl: './sideboard-detail.component.html',
  styleUrl: './sideboard-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SideboardDetailComponent implements OnDestroy {
  private readonly sideboardService = inject(SideboardService);
  private readonly cardImages = inject(MagicCardImagesService);

  // Inyectado automáticamente desde el parámetro de la ruta (:slug)
  readonly slug = input.required<string>();

  constructor() {
    effect(() => {
      // Al cargar o cambiar de mazo, hacer scroll a la parte superior de la pantalla
      this.slug();
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      }
    });
  }

  // Filtro de búsqueda de emparejamientos
  readonly matchupQuery = signal<string>('');
  readonly selectedDifficulty = signal<string>('all');

  // Pestaña o sección activa (matchups / decklist / tips / maybeboard)
  readonly activeSection = signal<'matchups' | 'decklist' | 'tips' | 'maybeboard'>('matchups');

  // Datos reactivos del mazo
  readonly deck = computed(() => this.sideboardService.getDeckBySlug(this.slug()));
  readonly decklist = computed<MagicDecklist | undefined>(() => MAGIC_DECKLISTS[this.slug()]);
  readonly mainDeckCount = computed(() => {
    const dl = this.decklist();
    if (!dl) return 0;
    const sum = (arr: { quantity: number }[]) => arr.reduce((a, c) => a + c.quantity, 0);
    return (
      sum(dl.creatures) +
      sum(dl.planeswalkers) +
      sum(dl.instants) +
      sum(dl.sorceries) +
      sum(dl.artifacts) +
      sum(dl.enchantments) +
      sum(dl.lands)
    );
  });

  // Emparejamientos filtrados reactivamente
  readonly filteredMatchups = computed(() => {
    const currentDeck = this.deck();
    if (!currentDeck) return [];
    const query = this.matchupQuery().toLowerCase().trim();
    const diff = this.selectedDifficulty();

    return currentDeck.matchups.filter((m) => {
      const matchesDiff = diff === 'all' || m.difficulty === diff;
      const matchesQuery = !query ||
        m.vsDeckName.toLowerCase().includes(query) ||
        m.inCards.some((c) => c.cardName.toLowerCase().includes(query)) ||
        m.outCards.some((c) => c.cardName.toLowerCase().includes(query));
      return matchesDiff && matchesQuery;
    });
  });

  // Emparejamiento seleccionado actualmente
  readonly selectedMatchupIndex = signal<number>(0);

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
    const input = event.target as HTMLInputElement;
    this.matchupQuery.set(input.value);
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
