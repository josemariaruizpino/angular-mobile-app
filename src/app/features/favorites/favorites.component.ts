import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GAMES } from '../../core/data/games';
import { FavoriteDeck } from '../../core/models/favorite.model';
import { GameId } from '../../core/models/game.model';
import { AuthService } from '../../core/services/auth.service';
import { FavoritesService } from '../../core/services/favorites.service';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

export type FavoritesSortMode = 'by-game' | 'recent' | 'alpha';

export interface FavoritesGroup {
  readonly gameId: GameId;
  readonly gameName: string;
  readonly gamePath: string;
  readonly items: FavoriteDeck[];
}

const GAME_META = new Map(GAMES.map((g) => [g.id, g]));

@Component({
  selector: 'app-favorites',
  standalone: true,
  imports: [RouterLink, IconComponent, TranslatePipe],
  templateUrl: './favorites.component.html',
  styleUrl: './favorites.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class FavoritesComponent {
  readonly favoritesService = inject(FavoritesService);
  readonly authService = inject(AuthService);

  readonly games = GAMES;
  readonly selectedGame = signal<GameId | 'all'>('all');
  readonly searchQuery = signal<string>('');
  readonly sortMode = signal<FavoritesSortMode>('by-game');

  readonly filteredFavorites = computed<FavoriteDeck[]>(() => {
    const gameFilter = this.selectedGame();
    const query = this.searchQuery().trim().toLowerCase();
    const sort = this.sortMode();

    let list = this.favoritesService.favorites();

    if (gameFilter !== 'all') {
      list = list.filter((item) => item.game === gameFilter);
    }

    if (query) {
      list = list.filter(
        (item) =>
          item.name.toLowerCase().includes(query) ||
          item.subtitle.toLowerCase().includes(query) ||
          this.getGameName(item.game).toLowerCase().includes(query)
      );
    }

    if (sort === 'alpha') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return [...list].sort((a, b) => b.addedAt - a.addedAt);
  });

  readonly groupedFavorites = computed<FavoritesGroup[]>(() => {
    const items = this.filteredFavorites();
    const groups: FavoritesGroup[] = [];

    for (const game of GAMES) {
      const gameItems = items
        .filter((i) => i.game === game.id)
        .sort((a, b) => a.name.localeCompare(b.name));
      if (gameItems.length > 0) {
        groups.push({
          gameId: game.id,
          gameName: game.name,
          gamePath: game.path,
          items: gameItems
        });
      }
    }

    return groups;
  });

  /** Bloques a pintar: uno por juego, o una sola lista sin título al ordenar. */
  readonly sections = computed<(Partial<FavoritesGroup> & { items: FavoriteDeck[] })[]>(() => {
    if (this.sortMode() === 'by-game') return this.groupedFavorites();
    const items = this.filteredFavorites();
    return items.length > 0 ? [{ items }] : [];
  });

  setGameFilter(game: GameId | 'all'): void {
    this.selectedGame.set(game);
  }

  setSortMode(mode: FavoritesSortMode): void {
    this.sortMode.set(mode);
  }

  onSearch(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.searchQuery.set(target.value);
  }

  onRemoveFavorite(id: string): void {
    this.favoritesService.removeFavorite(id);
  }

  getGameName(game: GameId): string {
    return GAME_META.get(game)?.name ?? game;
  }
}
