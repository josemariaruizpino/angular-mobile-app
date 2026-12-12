import { MatchupPlan, MaybeboardCard } from './sideboard.model';

export type RiftboundDomain = 'Fury' | 'Calm' | 'Mind' | 'Body' | 'Chaos' | 'Order';

export type RiftboundTier = 'S' | 'A' | 'B';

export type RiftboundArchetype = 'Aggro' | 'Tempo' | 'Midrange' | 'Control' | 'Combo';

export interface DecklistCard {
  name: string;
  quantity: number;
}

export interface RiftboundDecklist {
  legend: string;
  champion: string;
  units: DecklistCard[];
  spells: DecklistCard[];
  gears: DecklistCard[];
  battlefields: DecklistCard[];
  runes: DecklistCard[];
  sideboard: DecklistCard[];
}

export interface RiftboundDeck {
  id: string;
  slug: string;
  name: string;
  champion: string;
  tier: RiftboundTier;
  metaPercentage: string;
  metaCount: number;
  imageUrl: string;
  domains: RiftboundDomain[];
  archetypeType: RiftboundArchetype;
  legendAbility: string;
  runes: string;
  battlefields: string[];
  description: string;
  author?: string;
  decklistUrl?: string;
  decklistSource?: string;
  decklistEvent?: string;
  keyCards: string[];
  sideboardCards: string[];
  decklist?: RiftboundDecklist;
  maybeboard?: MaybeboardCard[];
  proTips?: string[];
  matchups: MatchupPlan[];
}
