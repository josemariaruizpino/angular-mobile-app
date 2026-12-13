import { GameId } from './game.model';

export interface FavoriteDeck {
  /** Clave compuesta única: `${game}:${slug}` */
  readonly id: string;
  readonly game: GameId;
  readonly slug: string;
  readonly name: string;
  readonly subtitle: string;
  readonly imageUrl?: string;
  readonly route: string;
  readonly addedAt: number;
}

export type FavoriteDeckInput = Omit<FavoriteDeck, 'id' | 'addedAt'>;

export type FavoritesSyncState = 'local' | 'syncing' | 'cloud';
