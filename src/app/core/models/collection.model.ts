export type CollectionGameId = 'riftbound' | 'magic';

export interface CollectionCatalogCard {
  readonly id: string;
  readonly name: string;
  readonly set: string;
  readonly setCode: string;
  readonly domains: readonly string[];
  readonly type: string;
  readonly rarity: string;
  readonly image: string;
  readonly cost?: number;
  readonly priceEur?: number;
  readonly foilPriceEur?: number;
  readonly cmUrl?: string;
  readonly hasFoil?: boolean;
  readonly orientation?: 'portrait' | 'landscape';
}

/** Alias retrocompatible para Riftbound */
export type RiftboundCatalogCard = CollectionCatalogCard;

export interface CardMarketInfo {
  readonly priceEur: number | null;
  readonly cmUrl: string;
}

export interface CardOwnership {
  readonly normal: number;
  readonly foil: number;
}

export type GameCollectionMap = Record<string, CardOwnership>;

export type CollectionSyncState = 'local' | 'syncing' | 'cloud';

export type OwnershipFilter = 'all' | 'owned' | 'missing' | 'foil';
