import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import {
  CardMarketInfo,
  CardOwnership,
  CollectionCatalogCard,
  CollectionGameId,
  CollectionSyncState,
  GameCollectionMap
} from '../models/collection.model';
import { AuthService } from './auth.service';

const MAX_COPIES_PER_VARIANT = 99;
const SUPPORTED_GAMES: readonly CollectionGameId[] = ['riftbound', 'magic'];

function guestKey(game: CollectionGameId): string {
  return `fdp_collection_${game}_guest`;
}

function userKey(game: CollectionGameId, uid: string): string {
  return `fdp_collection_${game}_user_${uid}`;
}

function guestCustomKey(game: CollectionGameId): string {
  return `fdp_collection_${game}_custom_guest`;
}

function userCustomKey(game: CollectionGameId, uid: string): string {
  return `fdp_collection_${game}_custom_user_${uid}`;
}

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

  private readonly _cardsByGame = signal<Record<CollectionGameId, GameCollectionMap>>({
    riftbound: this.readFromStorage(guestKey('riftbound')),
    magic: this.readFromStorage(guestKey('magic'))
  });

  private readonly _customCardsByGame = signal<Record<CollectionGameId, Record<string, CollectionCatalogCard>>>({
    riftbound: {},
    magic: this.readCustomFromStorage(guestCustomKey('magic'))
  });

  private readonly _syncStateByGame = signal<Record<CollectionGameId, CollectionSyncState>>({
    riftbound: 'local',
    magic: 'local'
  });

  private activeUid: string | null = null;
  private readonly saveTimers: Partial<Record<CollectionGameId, ReturnType<typeof setTimeout>>> = {};

  /** Señales retrocompatibles (apuntan a Riftbound por defecto) */
  readonly cards = computed(() => this._cardsByGame().riftbound);
  readonly syncState = computed(() => this._syncStateByGame().riftbound);

  readonly uniqueOwnedCount = computed(() => Object.keys(this._cardsByGame().riftbound).length);
  readonly totalCopiesCount = computed(() => this.countCopiesInMap(this._cardsByGame().riftbound));
  readonly totalFoilCount = computed(() => this.countFoilsInMap(this._cardsByGame().riftbound));

  /** Señales multi-juego */
  readonly cardsByGame = this._cardsByGame.asReadonly();
  readonly customCardsByGame = this._customCardsByGame.asReadonly();
  readonly syncStateByGame = this._syncStateByGame.asReadonly();

  readonly totalUniqueOwnedAllGames = computed(() => {
    const map = this._cardsByGame();
    return Object.keys(map.riftbound).length + Object.keys(map.magic).length;
  });

  constructor() {
    effect(() => {
      const user = this.authService.user();
      const uid = user?.uid ?? null;
      if (uid === this.activeUid) return;
      this.activeUid = uid;

      for (const g of SUPPORTED_GAMES) {
        const timer = this.saveTimers[g];
        if (timer) {
          clearTimeout(timer);
          delete this.saveTimers[g];
        }
      }

      if (uid) {
        for (const g of SUPPORTED_GAMES) {
          void this.loadForUser(g, uid);
        }
      } else {
        this._syncStateByGame.set({ riftbound: 'local', magic: 'local' });
        this._cardsByGame.set({
          riftbound: this.readFromStorage(guestKey('riftbound')),
          magic: this.readFromStorage(guestKey('magic'))
        });
        this._customCardsByGame.set({
          riftbound: {},
          magic: this.readCustomFromStorage(guestCustomKey('magic'))
        });
      }
    });
  }

  getCardsMap(game: CollectionGameId): GameCollectionMap {
    return this._cardsByGame()[game];
  }

  getSyncState(game: CollectionGameId): CollectionSyncState {
    return this._syncStateByGame()[game];
  }

  getUniqueOwnedCount(game: CollectionGameId): number {
    return Object.keys(this._cardsByGame()[game]).length;
  }

  getTotalCopiesCount(game: CollectionGameId): number {
    return this.countCopiesInMap(this._cardsByGame()[game]);
  }

  getTotalFoilCount(game: CollectionGameId): number {
    return this.countFoilsInMap(this._cardsByGame()[game]);
  }

  getCustomCards(game: CollectionGameId): CollectionCatalogCard[] {
    return Object.values(this._customCardsByGame()[game]);
  }

  registerCustomCard(game: CollectionGameId, card: CollectionCatalogCard): void {
    const currentAll = this._customCardsByGame();
    if (currentAll[game][card.id]) return;

    const updatedGame = { ...currentAll[game], [card.id]: card };
    this._customCardsByGame.set({ ...currentAll, [game]: updatedGame });

    const uid = this.activeUid;
    if (uid) {
      this.writeCustomToStorage(userCustomKey(game, uid), updatedGame);
    } else {
      this.writeCustomToStorage(guestCustomKey(game), updatedGame);
    }
  }

  getOwnership(cardId: string, game: CollectionGameId = 'riftbound'): CardOwnership {
    return this._cardsByGame()[game][cardId] ?? { normal: 0, foil: 0 };
  }

  getTotalOwned(cardId: string, game: CollectionGameId = 'riftbound'): number {
    const entry = this._cardsByGame()[game][cardId];
    return entry ? entry.normal + entry.foil : 0;
  }

  setQuantity(
    cardId: string,
    variant: 'normal' | 'foil',
    quantity: number,
    game: CollectionGameId = 'riftbound',
    customCardMeta?: CollectionCatalogCard
  ): void {
    const clamped = Math.max(0, Math.min(MAX_COPIES_PER_VARIANT, Math.floor(quantity)));
    const current = this.getOwnership(cardId, game);
    const updated: CardOwnership =
      variant === 'normal'
        ? { normal: clamped, foil: current.foil }
        : { normal: current.normal, foil: clamped };

    if (customCardMeta && (updated.normal > 0 || updated.foil > 0)) {
      this.registerCustomCard(game, customCardMeta);
    }

    const allGames = this._cardsByGame();
    const nextGameMap: GameCollectionMap = { ...allGames[game] };
    if (updated.normal === 0 && updated.foil === 0) {
      delete nextGameMap[cardId];
    } else {
      nextGameMap[cardId] = updated;
    }

    this._cardsByGame.set({ ...allGames, [game]: nextGameMap });
    this.persistCurrent(game, nextGameMap);
  }

  /** Importación en bloque (CSV ManaBox / Moxfield / etc.) con una sola escritura a caché/Firestore. */
  importEntries(
    game: CollectionGameId,
    entries: Record<string, CardOwnership>,
    customCards: readonly CollectionCatalogCard[] = [],
    mode: 'merge' | 'replace' = 'merge'
  ): { uniqueCards: number; totalCopies: number } {
    if (customCards.length > 0) {
      const currentCustomAll = this._customCardsByGame();
      const nextCustomGame: Record<string, CollectionCatalogCard> =
        mode === 'replace' ? {} : { ...currentCustomAll[game] };
      for (const card of customCards) {
        nextCustomGame[card.id] = card;
      }
      this._customCardsByGame.set({ ...currentCustomAll, [game]: nextCustomGame });
      const uid = this.activeUid;
      if (uid) {
        this.writeCustomToStorage(userCustomKey(game, uid), nextCustomGame);
      } else {
        this.writeCustomToStorage(guestCustomKey(game), nextCustomGame);
      }
    }

    const allGames = this._cardsByGame();
    const nextGameMap: GameCollectionMap = mode === 'replace' ? {} : { ...allGames[game] };
    let uniqueCards = 0;
    let totalCopies = 0;

    for (const [cardId, own] of Object.entries(entries)) {
      const addNormal = Math.max(0, Math.floor(own.normal));
      const addFoil = Math.max(0, Math.floor(own.foil));
      if (addNormal === 0 && addFoil === 0) continue;

      const prev = nextGameMap[cardId] ?? { normal: 0, foil: 0 };
      const normal = Math.min(MAX_COPIES_PER_VARIANT, prev.normal + addNormal);
      const foil = Math.min(MAX_COPIES_PER_VARIANT, prev.foil + addFoil);
      nextGameMap[cardId] = { normal, foil };
      uniqueCards += 1;
      totalCopies += addNormal + addFoil;
    }

    this._cardsByGame.set({ ...allGames, [game]: nextGameMap });
    this.persistCurrent(game, nextGameMap);
    return { uniqueCards, totalCopies };
  }

  increment(
    cardId: string,
    variant: 'normal' | 'foil' = 'normal',
    game: CollectionGameId = 'riftbound',
    customCardMeta?: CollectionCatalogCard
  ): void {
    const current = this.getOwnership(cardId, game);
    const nextVal = (variant === 'normal' ? current.normal : current.foil) + 1;
    this.setQuantity(cardId, variant, nextVal, game, customCardMeta);
  }

  decrement(
    cardId: string,
    variant: 'normal' | 'foil' = 'normal',
    game: CollectionGameId = 'riftbound'
  ): void {
    const current = this.getOwnership(cardId, game);
    const nextVal = (variant === 'normal' ? current.normal : current.foil) - 1;
    this.setQuantity(cardId, variant, nextVal, game);
  }

  toggleQuickOwned(cardId: string, game: CollectionGameId = 'riftbound'): void {
    if (this.getTotalOwned(cardId, game) > 0) {
      const allGames = this._cardsByGame();
      const nextGameMap: GameCollectionMap = { ...allGames[game] };
      delete nextGameMap[cardId];
      this._cardsByGame.set({ ...allGames, [game]: nextGameMap });
      this.persistCurrent(game, nextGameMap);
    } else {
      this.setQuantity(cardId, 'normal', 1, game);
    }
  }

  computeEstimatedValueEur(
    catalog: readonly CollectionCatalogCard[],
    game: CollectionGameId = 'riftbound'
  ): number {
    const map = this._cardsByGame()[game];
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

  buildOwnedByNameMap(
    catalog: readonly CollectionCatalogCard[],
    game: CollectionGameId = 'riftbound'
  ): Map<string, number> {
    const owned = this._cardsByGame()[game];
    const byName = new Map<string, number>();
    const seenIds = new Set<string>();

    for (const card of catalog) {
      if (seenIds.has(card.id)) continue;
      seenIds.add(card.id);

      const entry = owned[card.id];
      if (!entry) continue;
      const qty = entry.normal + entry.foil;
      if (qty <= 0) continue;

      const fullKey = normalizeRiftboundCardName(card.name);
      byName.set(fullKey, (byName.get(fullKey) ?? 0) + qty);

      if (card.name.includes('//')) {
        const frontKey = normalizeRiftboundCardName(card.name.split('//')[0]);
        if (frontKey && frontKey !== fullKey) {
          byName.set(frontKey, (byName.get(frontKey) ?? 0) + qty);
        }
      }
    }

    return byName;
  }

  buildCheapestMarketMap(
    catalog: readonly CollectionCatalogCard[],
    game: CollectionGameId = 'riftbound'
  ): Map<string, CardMarketInfo> {
    const map = new Map<string, CardMarketInfo>();
    const cmGame = game === 'magic' ? 'Magic' : 'Riftbound';

    const upsert = (key: string, price: number | null, url: string, cmUrl?: string) => {
      const existing = map.get(key);
      if (!existing) {
        map.set(key, { priceEur: price, cmUrl: url });
      } else if (price !== null && (existing.priceEur === null || price < existing.priceEur)) {
        map.set(key, { priceEur: price, cmUrl: cmUrl || existing.cmUrl });
      } else if (!existing.cmUrl.includes('/Singles/') && cmUrl) {
        map.set(key, { priceEur: existing.priceEur, cmUrl });
      }
    };

    for (const card of catalog) {
      const fullKey = normalizeRiftboundCardName(card.name);
      const price = typeof card.priceEur === 'number' && card.priceEur > 0 ? card.priceEur : null;
      const fallbackUrl = `https://www.cardmarket.com/en/${cmGame}/Products/Search?searchString=${encodeURIComponent(card.name)}`;
      const url = card.cmUrl || fallbackUrl;

      upsert(fullKey, price, url, card.cmUrl);
      if (card.name.includes('//')) {
        const frontKey = normalizeRiftboundCardName(card.name.split('//')[0]);
        if (frontKey && frontKey !== fullKey) {
          upsert(frontKey, price, url, card.cmUrl);
        }
      }
    }

    return map;
  }

  exportCsv(
    catalog: readonly CollectionCatalogCard[],
    game: CollectionGameId = 'riftbound'
  ): string {
    const map = this._cardsByGame()[game];
    const lines = ['ID,Name,Set,Rarity,Normal,Foil,EstValueEUR'];
    for (const card of catalog) {
      const own = map[card.id];
      if (!own) continue;
      const val =
        own.normal * (card.priceEur ?? 0) +
        own.foil * (card.foilPriceEur ?? card.priceEur ?? 0);
      const safeName = `"${card.name.replace(/"/g, '""')}"`;
      const safeSet = `"${card.set.replace(/"/g, '""')}"`;
      lines.push(
        `${card.id},${safeName},${safeSet},${card.rarity},${own.normal},${own.foil},${val.toFixed(2)}`
      );
    }
    return lines.join('\n');
  }

  clearCollection(game: CollectionGameId = 'riftbound'): void {
    const allGames = this._cardsByGame();
    this._cardsByGame.set({ ...allGames, [game]: {} });
    this.persistCurrent(game, {});
  }

  private countCopiesInMap(map: GameCollectionMap): number {
    let total = 0;
    for (const entry of Object.values(map)) {
      total += entry.normal + entry.foil;
    }
    return total;
  }

  private countFoilsInMap(map: GameCollectionMap): number {
    let total = 0;
    for (const entry of Object.values(map)) {
      total += entry.foil;
    }
    return total;
  }

  private setSyncState(game: CollectionGameId, state: CollectionSyncState): void {
    this._syncStateByGame.update((prev) => ({ ...prev, [game]: state }));
  }

  private persistCurrent(game: CollectionGameId, cards: GameCollectionMap): void {
    const uid = this.activeUid;
    if (uid) {
      this.writeToStorage(userKey(game, uid), cards);
      this.scheduleFirestoreSave(game, uid, cards);
    } else {
      this.writeToStorage(guestKey(game), cards);
    }
  }

  private scheduleFirestoreSave(game: CollectionGameId, uid: string, cards: GameCollectionMap): void {
    if (!this.authService.isConfigured()) return;
    const prevTimer = this.saveTimers[game];
    if (prevTimer) {
      clearTimeout(prevTimer);
    }
    this.setSyncState(game, 'syncing');
    this.saveTimers[game] = setTimeout(() => {
      delete this.saveTimers[game];
      void this.saveToFirestore(game, uid, cards);
    }, 350);
  }

  private async loadForUser(game: CollectionGameId, uid: string): Promise<void> {
    const localUser = this.readFromStorage(userKey(game, uid));
    const guestCards = this.readFromStorage(guestKey(game));
    const mergedLocal = this.mergeCollections(localUser, guestCards);

    const localCustom = {
      ...this.readCustomFromStorage(guestCustomKey(game)),
      ...this.readCustomFromStorage(userCustomKey(game, uid))
    };

    this._cardsByGame.update((prev) => ({ ...prev, [game]: mergedLocal }));
    this._customCardsByGame.update((prev) => ({ ...prev, [game]: localCustom }));
    this.writeToStorage(userKey(game, uid), mergedLocal);
    if (Object.keys(localCustom).length > 0) {
      this.writeCustomToStorage(userCustomKey(game, uid), localCustom);
    }

    if (!this.authService.isConfigured()) {
      this.setSyncState(game, 'local');
      return;
    }

    this.setSyncState(game, 'syncing');
    try {
      const { cards: cloudCards, customCards: cloudCustom } = await this.fetchFromFirestore(game, uid);
      if (this.activeUid !== uid) return;

      const finalMerged = this.mergeCollections(cloudCards, mergedLocal);
      const finalCustom = { ...cloudCustom, ...localCustom };

      this._cardsByGame.update((prev) => ({ ...prev, [game]: finalMerged }));
      this._customCardsByGame.update((prev) => ({ ...prev, [game]: finalCustom }));
      this.writeToStorage(userKey(game, uid), finalMerged);
      if (Object.keys(finalCustom).length > 0) {
        this.writeCustomToStorage(userCustomKey(game, uid), finalCustom);
      }

      const changed =
        JSON.stringify(finalMerged) !== JSON.stringify(cloudCards) ||
        JSON.stringify(finalCustom) !== JSON.stringify(cloudCustom);

      if (changed) {
        await this.saveToFirestore(game, uid, finalMerged);
      } else {
        this.setSyncState(game, 'cloud');
      }

      if (Object.keys(guestCards).length > 0) {
        this.writeToStorage(guestKey(game), {});
      }
    } catch {
      if (this.activeUid === uid) {
        this.setSyncState(game, 'local');
      }
    }
  }

  private async fetchFromFirestore(
    game: CollectionGameId,
    uid: string
  ): Promise<{ cards: GameCollectionMap; customCards: Record<string, CollectionCatalogCard> }> {
    const [{ getApps, getApp, initializeApp }, fsMod] = await Promise.all([
      import('firebase/app'),
      import('firebase/firestore')
    ]);
    const app = getApps().length > 0 ? getApp() : initializeApp(environment.firebase);
    const db = fsMod.getFirestore(app);
    const docRef = fsMod.doc(db, 'users', uid, 'collections', game);
    const snap = await fsMod.getDoc(docRef);
    if (!snap.exists()) {
      return { cards: {}, customCards: {} };
    }
    const data = snap.data() as { cards?: unknown; customCards?: unknown };
    return {
      cards: this.sanitizeMap(data.cards),
      customCards: this.sanitizeCustomCards(data.customCards)
    };
  }

  private async saveToFirestore(
    game: CollectionGameId,
    uid: string,
    cards: GameCollectionMap
  ): Promise<void> {
    if (!this.authService.isConfigured()) return;
    try {
      const [{ getApps, getApp, initializeApp }, fsMod] = await Promise.all([
        import('firebase/app'),
        import('firebase/firestore')
      ]);
      const app = getApps().length > 0 ? getApp() : initializeApp(environment.firebase);
      const db = fsMod.getFirestore(app);
      const docRef = fsMod.doc(db, 'users', uid, 'collections', game);

      // Guardar solo los metadatos custom de cartas que aún están en propiedad
      const customAll = this._customCardsByGame()[game];
      const activeCustom: Record<string, CollectionCatalogCard> = {};
      for (const [id, meta] of Object.entries(customAll)) {
        if (cards[id]) {
          activeCustom[id] = meta;
        }
      }

      await fsMod.setDoc(
        docRef,
        {
          cards,
          customCards: activeCustom,
          updatedAt: Date.now()
        },
        { merge: true }
      );
      if (this.activeUid === uid) {
        this.setSyncState(game, 'cloud');
      }
    } catch {
      if (this.activeUid === uid) {
        this.setSyncState(game, 'local');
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
      // Ignore storage errors
    }
  }

  private readCustomFromStorage(key: string): Record<string, CollectionCatalogCard> {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return {};
      return this.sanitizeCustomCards(JSON.parse(raw));
    } catch {
      return {};
    }
  }

  private writeCustomToStorage(
    key: string,
    customCards: Record<string, CollectionCatalogCard>
  ): void {
    try {
      if (Object.keys(customCards).length === 0) {
        localStorage.removeItem(key);
      } else {
        localStorage.setItem(key, JSON.stringify(customCards));
      }
    } catch {
      // Ignore storage errors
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

  private sanitizeCustomCards(raw: unknown): Record<string, CollectionCatalogCard> {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    const out: Record<string, CollectionCatalogCard> = {};
    for (const [id, val] of Object.entries(raw as Record<string, unknown>)) {
      if (!id || !val || typeof val !== 'object') continue;
      const o = val as Record<string, unknown>;
      if (typeof o['name'] === 'string' && typeof o['image'] === 'string') {
        out[id] = {
          id,
          name: o['name'],
          set: typeof o['set'] === 'string' ? o['set'] : 'Magic',
          setCode: typeof o['setCode'] === 'string' ? o['setCode'] : 'MTG',
          domains: Array.isArray(o['domains']) ? (o['domains'] as string[]) : ['Colorless'],
          type: typeof o['type'] === 'string' ? o['type'] : 'Card',
          rarity: typeof o['rarity'] === 'string' ? o['rarity'] : 'Common',
          image: o['image'],
          priceEur: typeof o['priceEur'] === 'number' ? o['priceEur'] : undefined,
          foilPriceEur: typeof o['foilPriceEur'] === 'number' ? o['foilPriceEur'] : undefined,
          cmUrl: typeof o['cmUrl'] === 'string' ? o['cmUrl'] : undefined,
          hasFoil: Boolean(o['hasFoil'])
        };
      }
    }
    return out;
  }
}
