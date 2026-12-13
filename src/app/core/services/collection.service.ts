import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import {
  CardMarketInfo,
  CardOwnership,
  CollectionSyncState,
  GameCollectionMap,
  RiftboundCatalogCard
} from '../models/collection.model';
import { AuthService } from './auth.service';

const GUEST_COLLECTION_KEY = 'fdp_collection_riftbound_guest';
const USER_COLLECTION_PREFIX = 'fdp_collection_riftbound_user_';
const MAX_COPIES_PER_VARIANT = 99;

export function normalizeRiftboundCardName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

@Injectable({
  providedIn: 'root'
})
export class CollectionService {
  private readonly authService = inject(AuthService);

  private readonly _cards = signal<GameCollectionMap>(this.readFromStorage(GUEST_COLLECTION_KEY));
  private readonly _syncState = signal<CollectionSyncState>('local');
  private activeUid: string | null = null;
  private saveTimer: ReturnType<typeof setTimeout> | null = null;

  readonly cards = this._cards.asReadonly();
  readonly syncState = this._syncState.asReadonly();

  readonly uniqueOwnedCount = computed(() => Object.keys(this._cards()).length);

  readonly totalCopiesCount = computed(() => {
    let total = 0;
    for (const entry of Object.values(this._cards())) {
      total += entry.normal + entry.foil;
    }
    return total;
  });

  readonly totalFoilCount = computed(() => {
    let total = 0;
    for (const entry of Object.values(this._cards())) {
      total += entry.foil;
    }
    return total;
  });

  constructor() {
    // Reacciona a cambios de sesión para cargar/sincronizar la colección del perfil
    effect(() => {
      const user = this.authService.user();
      const uid = user?.uid ?? null;
      if (uid === this.activeUid) {
        return;
      }
      this.activeUid = uid;
      if (this.saveTimer) {
        clearTimeout(this.saveTimer);
        this.saveTimer = null;
      }
      if (uid) {
        void this.loadForUser(uid);
      } else {
        this._syncState.set('local');
        this._cards.set(this.readFromStorage(GUEST_COLLECTION_KEY));
      }
    });
  }

  getOwnership(cardId: string): CardOwnership {
    return this._cards()[cardId] ?? { normal: 0, foil: 0 };
  }

  getTotalOwned(cardId: string): number {
    const entry = this._cards()[cardId];
    return entry ? entry.normal + entry.foil : 0;
  }

  setQuantity(cardId: string, variant: 'normal' | 'foil', quantity: number): void {
    const clamped = Math.max(0, Math.min(MAX_COPIES_PER_VARIANT, Math.floor(quantity)));
    const current = this.getOwnership(cardId);
    const updated: CardOwnership =
      variant === 'normal'
        ? { normal: clamped, foil: current.foil }
        : { normal: current.normal, foil: clamped };

    const next: GameCollectionMap = { ...this._cards() };
    if (updated.normal === 0 && updated.foil === 0) {
      delete next[cardId];
    } else {
      next[cardId] = updated;
    }

    this._cards.set(next);
    this.persistCurrent(next);
  }

  increment(cardId: string, variant: 'normal' | 'foil' = 'normal'): void {
    const current = this.getOwnership(cardId);
    const nextVal = (variant === 'normal' ? current.normal : current.foil) + 1;
    this.setQuantity(cardId, variant, nextVal);
  }

  decrement(cardId: string, variant: 'normal' | 'foil' = 'normal'): void {
    const current = this.getOwnership(cardId);
    const nextVal = (variant === 'normal' ? current.normal : current.foil) - 1;
    this.setQuantity(cardId, variant, nextVal);
  }

  toggleQuickOwned(cardId: string): void {
    if (this.getTotalOwned(cardId) > 0) {
      const next: GameCollectionMap = { ...this._cards() };
      delete next[cardId];
      this._cards.set(next);
      this.persistCurrent(next);
    } else {
      this.setQuantity(cardId, 'normal', 1);
    }
  }

  computeEstimatedValueEur(catalog: readonly RiftboundCatalogCard[]): number {
    const map = this._cards();
    let total = 0;
    for (const card of catalog) {
      const own = map[card.id];
      if (!own) continue;
      if (own.normal > 0 && card.priceEur) {
        total += own.normal * card.priceEur;
      }
      if (own.foil > 0) {
        const foilUnit = card.foilPriceEur ?? card.priceEur ?? 0;
        total += own.foil * foilUnit;
      }
    }
    return Math.round(total * 100) / 100;
  }

  /**
   * Suma las copias en propiedad (Normal + Foil) agrupadas por nombre normalizado de carta,
   * sumando todas las ediciones/versiones de la misma carta en el catálogo.
   */
  buildOwnedByNameMap(catalog: readonly RiftboundCatalogCard[]): Map<string, number> {
    const owned = this._cards();
    const byName = new Map<string, number>();

    for (const card of catalog) {
      const entry = owned[card.id];
      if (!entry) continue;
      const qty = entry.normal + entry.foil;
      if (qty <= 0) continue;
      const key = normalizeRiftboundCardName(card.name);
      byName.set(key, (byName.get(key) ?? 0) + qty);
    }

    return byName;
  }

  /**
   * Devuelve para cada carta (clave normalizada) el precio mínimo disponible en Cardmarket (€)
   * entre todas sus ediciones y el enlace directo a Cardmarket.
   */
  buildCheapestMarketMap(catalog: readonly RiftboundCatalogCard[]): Map<string, CardMarketInfo> {
    const map = new Map<string, CardMarketInfo>();

    for (const card of catalog) {
      const key = normalizeRiftboundCardName(card.name);
      const price = typeof card.priceEur === 'number' && card.priceEur > 0 ? card.priceEur : null;
      const fallbackUrl = `https://www.cardmarket.com/en/Riftbound/Products/Search?searchString=${encodeURIComponent(card.name)}`;
      const url = card.cmUrl || fallbackUrl;
      const existing = map.get(key);

      if (!existing) {
        map.set(key, { priceEur: price, cmUrl: url });
      } else if (price !== null && (existing.priceEur === null || price < existing.priceEur)) {
        map.set(key, { priceEur: price, cmUrl: card.cmUrl || existing.cmUrl });
      } else if (!existing.cmUrl.includes('/Singles/') && card.cmUrl) {
        map.set(key, { priceEur: existing.priceEur, cmUrl: card.cmUrl });
      }
    }

    return map;
  }

  exportCsv(catalog: readonly RiftboundCatalogCard[]): string {
    const map = this._cards();
    const lines = ['ID,Name,Set,Rarity,Normal,Foil,EstValueEUR'];
    for (const card of catalog) {
      const own = map[card.id];
      if (!own) continue;
      const val =
        (own.normal * (card.priceEur ?? 0)) +
        (own.foil * (card.foilPriceEur ?? card.priceEur ?? 0));
      const safeName = `"${card.name.replace(/"/g, '""')}"`;
      const safeSet = `"${card.set.replace(/"/g, '""')}"`;
      lines.push(
        `${card.id},${safeName},${safeSet},${card.rarity},${own.normal},${own.foil},${val.toFixed(2)}`
      );
    }
    return lines.join('\n');
  }

  clearCollection(): void {
    this._cards.set({});
    this.persistCurrent({});
  }

  private persistCurrent(cards: GameCollectionMap): void {
    const uid = this.activeUid;
    if (uid) {
      this.writeToStorage(USER_COLLECTION_PREFIX + uid, cards);
      this.scheduleFirestoreSave(uid, cards);
    } else {
      this.writeToStorage(GUEST_COLLECTION_KEY, cards);
    }
  }

  private scheduleFirestoreSave(uid: string, cards: GameCollectionMap): void {
    if (!this.authService.isConfigured()) return;
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
    }
    this._syncState.set('syncing');
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      void this.saveToFirestore(uid, cards);
    }, 350);
  }

  private async loadForUser(uid: string): Promise<void> {
    const localUser = this.readFromStorage(USER_COLLECTION_PREFIX + uid);
    const guestCards = this.readFromStorage(GUEST_COLLECTION_KEY);
    const mergedLocal = this.mergeCollections(localUser, guestCards);

    this._cards.set(mergedLocal);
    this.writeToStorage(USER_COLLECTION_PREFIX + uid, mergedLocal);

    if (!this.authService.isConfigured()) {
      this._syncState.set('local');
      return;
    }

    this._syncState.set('syncing');
    try {
      const cloudCards = await this.fetchFromFirestore(uid);
      if (this.activeUid !== uid) return;

      const finalMerged = this.mergeCollections(cloudCards, mergedLocal);
      this._cards.set(finalMerged);
      this.writeToStorage(USER_COLLECTION_PREFIX + uid, finalMerged);

      const changed = JSON.stringify(finalMerged) !== JSON.stringify(cloudCards);
      if (changed) {
        await this.saveToFirestore(uid, finalMerged);
      } else {
        this._syncState.set('cloud');
      }

      if (Object.keys(guestCards).length > 0) {
        this.writeToStorage(GUEST_COLLECTION_KEY, {});
      }
    } catch {
      if (this.activeUid === uid) {
        this._syncState.set('local');
      }
    }
  }

  private async fetchFromFirestore(uid: string): Promise<GameCollectionMap> {
    const [{ getApps, getApp, initializeApp }, fsMod] = await Promise.all([
      import('firebase/app'),
      import('firebase/firestore')
    ]);
    const app = getApps().length > 0 ? getApp() : initializeApp(environment.firebase);
    const db = fsMod.getFirestore(app);
    const docRef = fsMod.doc(db, 'users', uid, 'collections', 'riftbound');
    const snap = await fsMod.getDoc(docRef);
    if (!snap.exists()) {
      return {};
    }
    const data = snap.data() as { cards?: unknown };
    return this.sanitizeMap(data.cards);
  }

  private async saveToFirestore(uid: string, cards: GameCollectionMap): Promise<void> {
    if (!this.authService.isConfigured()) return;
    try {
      const [{ getApps, getApp, initializeApp }, fsMod] = await Promise.all([
        import('firebase/app'),
        import('firebase/firestore')
      ]);
      const app = getApps().length > 0 ? getApp() : initializeApp(environment.firebase);
      const db = fsMod.getFirestore(app);
      const docRef = fsMod.doc(db, 'users', uid, 'collections', 'riftbound');
      await fsMod.setDoc(
        docRef,
        {
          cards,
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

  private mergeCollections(a: GameCollectionMap, b: GameCollectionMap): GameCollectionMap {
    const merged: GameCollectionMap = { ...a };
    for (const [cardId, ownB] of Object.entries(b)) {
      const ownA = merged[cardId];
      if (!ownA) {
        merged[cardId] = ownB;
      } else {
        merged[cardId] = {
          normal: Math.max(ownA.normal, ownB.normal),
          foil: Math.max(ownA.foil, ownB.foil)
        };
      }
    }
    return merged;
  }

  private readFromStorage(key: string): GameCollectionMap {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return {};
      return this.sanitizeMap(JSON.parse(raw));
    } catch {
      return {};
    }
  }

  private writeToStorage(key: string, cards: GameCollectionMap): void {
    try {
      if (Object.keys(cards).length === 0) {
        localStorage.removeItem(key);
      } else {
        localStorage.setItem(key, JSON.stringify(cards));
      }
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }

  private sanitizeMap(raw: unknown): GameCollectionMap {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    const result: GameCollectionMap = {};
    for (const [cardId, value] of Object.entries(raw as Record<string, unknown>)) {
      if (!cardId || !value || typeof value !== 'object') continue;
      const obj = value as Record<string, unknown>;
      const normal =
        typeof obj['normal'] === 'number' && Number.isFinite(obj['normal'])
          ? Math.max(0, Math.min(MAX_COPIES_PER_VARIANT, Math.floor(obj['normal'])))
          : 0;
      const foil =
        typeof obj['foil'] === 'number' && Number.isFinite(obj['foil'])
          ? Math.max(0, Math.min(MAX_COPIES_PER_VARIANT, Math.floor(obj['foil'])))
          : 0;
      if (normal > 0 || foil > 0) {
        result[cardId] = { normal, foil };
      }
    }
    return result;
  }
}
