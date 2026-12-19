import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import { GAMES } from '../data/games';
import { Game, GameId } from '../models/game.model';
import { AuthService } from './auth.service';

const GUEST_GAMES_KEY = 'fdp_selected_games_guest';
const USER_GAMES_PREFIX = 'fdp_selected_games_user_';
const VALID_GAME_IDS = new Set<string>(GAMES.map((g) => g.id));

interface StoredGamesPayload {
  ids: GameId[];
  completed: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class SelectedGamesService {
  private readonly authService = inject(AuthService);

  private readonly initialGuest = this.readFromStorage(GUEST_GAMES_KEY);
  private readonly _selectedIds = signal<GameId[]>(this.initialGuest.ids);
  private readonly _hasCompleted = signal<boolean>(this.initialGuest.completed);
  private activeUid: string | null = null;

  readonly selectedIds = this._selectedIds.asReadonly();
  readonly hasCompletedSelection = this._hasCompleted.asReadonly();

  /** Juegos visibles en el header y drawer (si aún no eligió ninguno, muestra todos). */
  readonly selectedGames = computed<readonly Game[]>(() => {
    const ids = this._selectedIds();
    if (ids.length === 0) {
      return GAMES;
    }
    // Respeta el orden elegido: el primero es el juego con el que se entra
    const filtered = ids
      .map((id) => GAMES.find((g) => g.id === id))
      .filter((g): g is Game => !!g);
    return filtered.length > 0 ? filtered : GAMES;
  });

  readonly defaultRoute = computed<string>(() => {
    const list = this.selectedGames();
    // Se entra directamente al primer juego elegido; si hay varios, se cambia con las pestañas.
    if (list[0]) {
      return list[0].path;
    }
    return '/my-games';
  });

  constructor() {
    effect(() => {
      const user = this.authService.user();
      const uid = user?.uid ?? null;
      if (uid === this.activeUid) return;
      this.activeUid = uid;

      if (uid) {
        void this.loadForUser(uid);
      } else {
        const guest = this.readFromStorage(GUEST_GAMES_KEY);
        this._selectedIds.set(guest.ids);
        this._hasCompleted.set(guest.completed);
      }
    });
  }

  isSelected(id: GameId): boolean {
    return this._selectedIds().includes(id);
  }

  confirmSelection(ids: readonly GameId[]): void {
    const clean = this.sanitizeIds(ids);
    if (clean.length === 0) return;
    this._selectedIds.set(clean);
    this._hasCompleted.set(true);
    this.persistCurrent({ ids: clean, completed: true });
  }

  clearSelection(): void {
    this._selectedIds.set([]);
    this._hasCompleted.set(false);
    this.persistCurrent({ ids: [], completed: false });
  }

  private persistCurrent(payload: StoredGamesPayload): void {
    const uid = this.activeUid;
    if (uid) {
      this.writeToStorage(USER_GAMES_PREFIX + uid, payload);
      void this.saveToFirestore(uid, payload);
    } else {
      this.writeToStorage(GUEST_GAMES_KEY, payload);
    }
  }

  private async loadForUser(uid: string): Promise<void> {
    const localUser = this.readFromStorage(USER_GAMES_PREFIX + uid);
    const guest = this.readFromStorage(GUEST_GAMES_KEY);

    const bestLocal: StoredGamesPayload = localUser.completed
      ? localUser
      : guest.completed
        ? guest
        : { ids: [], completed: false };

    this._selectedIds.set(bestLocal.ids);
    this._hasCompleted.set(bestLocal.completed);

    if (!this.authService.isConfigured()) {
      return;
    }

    try {
      const cloud = await this.fetchFromFirestore(uid);
      if (this.activeUid !== uid) return;

      if (cloud && cloud.ids.length > 0) {
        this._selectedIds.set(cloud.ids);
        this._hasCompleted.set(true);
        this.writeToStorage(USER_GAMES_PREFIX + uid, { ids: cloud.ids, completed: true });
      } else if (bestLocal.completed && bestLocal.ids.length > 0) {
        this.writeToStorage(USER_GAMES_PREFIX + uid, bestLocal);
        await this.saveToFirestore(uid, bestLocal);
      }
    } catch {
      // Fallback silencioso a almacenamiento local
    }
  }

  private async fetchFromFirestore(uid: string): Promise<StoredGamesPayload | null> {
    const [{ getApps, getApp, initializeApp }, fsMod] = await Promise.all([
      import('firebase/app'),
      import('firebase/firestore')
    ]);
    const app = getApps().length > 0 ? getApp() : initializeApp(environment.firebase);
    const db = fsMod.getFirestore(app);
    const docRef = fsMod.doc(db, 'users', uid, 'preferences', 'games');
    const snap = await fsMod.getDoc(docRef);
    if (!snap.exists()) return null;
    const data = snap.data() as { ids?: unknown };
    const ids = this.sanitizeIds(data.ids);
    return ids.length > 0 ? { ids, completed: true } : null;
  }

  private async saveToFirestore(uid: string, payload: StoredGamesPayload): Promise<void> {
    if (!this.authService.isConfigured()) return;
    try {
      const [{ getApps, getApp, initializeApp }, fsMod] = await Promise.all([
        import('firebase/app'),
        import('firebase/firestore')
      ]);
      const app = getApps().length > 0 ? getApp() : initializeApp(environment.firebase);
      const db = fsMod.getFirestore(app);
      const docRef = fsMod.doc(db, 'users', uid, 'preferences', 'games');
      await fsMod.setDoc(
        docRef,
        {
          ids: payload.ids,
          updatedAt: Date.now()
        },
        { merge: true }
      );
    } catch {
      // Ignore offline errors
    }
  }

  private readFromStorage(key: string): StoredGamesPayload {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return { ids: [], completed: false };
      const parsed = JSON.parse(raw) as { ids?: unknown; completed?: unknown };
      const ids = this.sanitizeIds(parsed?.ids);
      return {
        ids,
        completed: Boolean(parsed?.completed) && ids.length > 0
      };
    } catch {
      return { ids: [], completed: false };
    }
  }

  private writeToStorage(key: string, payload: StoredGamesPayload): void {
    try {
      if (!payload.completed || payload.ids.length === 0) {
        localStorage.removeItem(key);
      } else {
        localStorage.setItem(key, JSON.stringify(payload));
      }
    } catch {
      // Ignore storage errors
    }
  }

  private sanitizeIds(raw: unknown): GameId[] {
    if (!Array.isArray(raw)) return [];
    const seen = new Set<GameId>();
    const result: GameId[] = [];
    for (const item of raw) {
      if (typeof item === 'string' && VALID_GAME_IDS.has(item)) {
        const id = item as GameId;
        if (!seen.has(id)) {
          seen.add(id);
          result.push(id);
        }
      }
    }
    return result;
  }
}
