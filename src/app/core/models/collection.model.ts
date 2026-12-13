export interface RiftboundCatalogCard {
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
  readonly hasFoil?: boolean;
  readonly orientation?: 'portrait' | 'landscape';
}

export interface CardOwnership {
  readonly normal: number;
  readonly foil: number;
}

export type GameCollectionMap = Record<string, CardOwnership>;

export type CollectionSyncState = 'local' | 'syncing' | 'cloud';

export type OwnershipFilter = 'all' | 'owned' | 'missing' | 'foil';
