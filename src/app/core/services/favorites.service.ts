import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import { FavoriteDeck, FavoriteDeckInput, FavoritesSyncState } from '../models/favorite.model';
import { GameId } from '../models/game.model';
import { AuthService } from './auth.service';

const GUEST_FAVORITES_KEY = 'fdp_favorites_guest';
const USER_FAVORITES_PREFIX = 'fdp_favorites_user_';

export function buildFavoriteId(game: GameId, slug: string): string {
  return `${game}:${slug}`;
}

@Injectable({
  providedIn: 'root'
})
export class FavoritesService {
  private readonly authService = inject(AuthService);

  private readonly _favorites = signal<FavoriteDeck[]>(this.readFromStorage(GUEST_FAVORITES_KEY));
  private readonly _syncState = signal<FavoritesSyncState>('local');
  private activeUid: string | null = null;

  readonly favorites = this._favorites.asReadonly();
  readonly syncState = this._syncState.asReadonly();

  readonly count = computed(() => this._favorites().length);

  readonly favoriteIds = computed(() => {
    const set = new Set<string>();
    for (const item of this._favorites()) {
      set.add(item.id);
    }
    return set;
  });

  readonly countByGame = computed<Record<GameId, number>>(() => {
    const counts: Record<GameId, number> = {
      magic: 0,
      riftbound: 0,
      cyberpunk: 0,
      lorcana: 0,
      pokemon: 0
    };
    for (const fav of this._favorites()) {
      if (fav.game in counts) {
        counts[fav.game] += 1;
      }
    }
    return counts;
  });

  constructor() {
    // Reacciona automáticamente a cambios de sesión (invitado <-> cuenta Google)
    effect(() => {
      const user = this.authService.user();
      const uid = user?.uid ?? null;
      if (uid === this.activeUid) {
        return;
      }
      this.activeUid = uid;
      if (uid) {
        void this.loadForUser(uid);
      } else {
        this._syncState.set('local');
        this._favorites.set(this.readFromStorage(GUEST_FAVORITES_KEY));
      }
    });
  }

  isFavorite(game: GameId, slug: string): boolean {
    return this.favoriteIds().has(buildFavoriteId(game, slug));
  }

  toggleFavorite(input: FavoriteDeckInput): boolean {
    const id = buildFavoriteId(input.game, input.slug);
    const exists = this.favoriteIds().has(id);

    if (exists) {
      this.removeFavorite(id);
      return false;
    }

    const entry: FavoriteDeck = {
      ...input,
      id,
      addedAt: Date.now()
    };

    const next = [entry, ...this._favorites().filter((f) => f.id !== id)];
    this._favorites.set(next);
    this.persistCurrent(next);
    return true;
  }

  removeFavorite(id: string): void {
    const next = this._favorites().filter((f) => f.id !== id);
    this._favorites.set(next);
    this.persistCurrent(next);
  }

  clearAll(): void {
    this._favorites.set([]);
    this.persistCurrent([]);
  }

  private persistCurrent(items: FavoriteDeck[]): void {
    const uid = this.activeUid;
    if (uid) {
      this.writeToStorage(USER_FAVORITES_PREFIX + uid, items);
      void this.saveToFirestore(uid, items);
    } else {
      this.writeToStorage(GUEST_FAVORITES_KEY, items);
    }
  }

  private async loadForUser(uid: string): Promise<void> {
    const localUserItems = this.readFromStorage(USER_FAVORITES_PREFIX + uid);
    const guestItems = this.readFromStorage(GUEST_FAVORITES_KEY);
    const mergedLocal = this.mergeLists(localUserItems, guestItems);

    this._favorites.set(mergedLocal);
    this.writeToStorage(USER_FAVORITES_PREFIX + uid, mergedLocal);

    if (!this.authService.isConfigured()) {
      this._syncState.set('local');
      return;
    }

    this._syncState.set('syncing');
    try {
      const firestoreItems = await this.fetchFromFirestore(uid);
      if (this.activeUid !== uid) return;

      const finalMerged = this.mergeLists(firestoreItems, mergedLocal);
      this._favorites.set(finalMerged);
      this.writeToStorage(USER_FAVORITES_PREFIX + uid, finalMerged);

      // Si había favoritos locales/invitado nuevos, los subimos a la nube
      if (finalMerged.length !== firestoreItems.length) {
        await this.saveToFirestore(uid, finalMerged);
      } else {
        this._syncState.set('cloud');
      }

      // Limpiamos los favoritos de invitado ya migrados a la cuenta
      if (guestItems.length > 0) {
        this.writeToStorage(GUEST_FAVORITES_KEY, []);
      }
    } catch {
      // Fallback transparente a almacenamiento local si Firestore no está activo o sin red
      if (this.activeUid === uid) {
        this._syncState.set('local');
      }
    }
  }

  private async fetchFromFirestore(uid: string): Promise<FavoriteDeck[]> {
    const [{ getApps, getApp, initializeApp }, fsMod] = await Promise.all([
      import('firebase/app'),
      import('firebase/firestore')
    ]);
    const app = getApps().length > 0 ? getApp() : initializeApp(environment.firebase);
    const db = fsMod.getFirestore(app);
    const docRef = fsMod.doc(db, 'users', uid, 'preferences', 'favorites');
    const snap = await fsMod.getDoc(docRef);
    if (!snap.exists()) {
      return [];
    }
    const data = snap.data() as { items?: unknown };
    return this.sanitizeList(data.items);
  }

  private async saveToFirestore(uid: string, items: FavoriteDeck[]): Promise<void> {
    if (!this.authService.isConfigured()) return;
    this._syncState.set('syncing');
    try {
      const [{ getApps, getApp, initializeApp }, fsMod] = await Promise.all([
        import('firebase/app'),
        import('firebase/firestore')
      ]);
      const app = getApps().length > 0 ? getApp() : initializeApp(environment.firebase);
      const db = fsMod.getFirestore(app);
      const docRef = fsMod.doc(db, 'users', uid, 'preferences', 'favorites');
      await fsMod.setDoc(
        docRef,
        {
          items,
          updatedAt: Date.now()
        },
        { merge: true }
      );
      if (this.activeUid === uid) {
        this._syncState.set('cloud');
      }
    } catch {
      if (this.activeUid === uid) {
        this._syncState.set('local');
      }
    }
  }

  private mergeLists(primary: FavoriteDeck[], secondary: FavoriteDeck[]): FavoriteDeck[] {
    const map = new Map<string, FavoriteDeck>();
    for (const item of primary) {
      map.set(item.id, item);
    }
    for (const item of secondary) {
      const existing = map.get(item.id);
      if (!existing || item.addedAt > existing.addedAt) {
        map.set(item.id, item);
      }
    }
    return Array.from(map.values()).sort((a, b) => b.addedAt - a.addedAt);
  }

  private readFromStorage(key: string): FavoriteDeck[] {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return [];
      return this.sanitizeList(JSON.parse(raw));
    } catch {
      return [];
    }
  }

  private writeToStorage(key: string, items: FavoriteDeck[]): void {
    try {
      if (items.length === 0) {
        localStorage.removeItem(key);
      } else {
        localStorage.setItem(key, JSON.stringify(items));
      }
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }

  private sanitizeList(raw: unknown): FavoriteDeck[] {
    if (!Array.isArray(raw)) return [];
    const validGames = new Set<string>(['magic', 'riftbound', 'cyberpunk', 'lorcana', 'pokemon']);
    const result: FavoriteDeck[] = [];
    for (const entry of raw) {
      if (!entry || typeof entry !== 'object') continue;
      const obj = entry as Record<string, unknown>;
      const game = typeof obj['game'] === 'string' && validGames.has(obj['game'])
        ? (obj['game'] as GameId)
        : null;
      const slug = typeof obj['slug'] === 'string' ? obj['slug'] : '';
      const name = typeof obj['name'] === 'string' ? obj['name'] : '';
      const route = typeof obj['route'] === 'string' ? obj['route'] : '';
      if (!game || !slug || !name || !route) continue;
      result.push({
        id: buildFavoriteId(game, slug),
        game,
        slug,
        name,
        subtitle: typeof obj['subtitle'] === 'string' ? obj['subtitle'] : '',
        imageUrl: typeof obj['imageUrl'] === 'string' ? obj['imageUrl'] : undefined,
        route,
        addedAt: typeof obj['addedAt'] === 'number' ? obj['addedAt'] : Date.now()
      });
    }
    return result;
  }
}
