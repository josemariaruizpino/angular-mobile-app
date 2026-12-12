import { MatchupPlan, MaybeboardCard } from './sideboard.model';

export type PokemonEnergyType =
  | 'Psychic'
  | 'Darkness'
  | 'Fighting'
  | 'Grass'
  | 'Fire'
  | 'Water'
  | 'Lightning'
  | 'Metal'
  | 'Dragon'
  | 'Colorless';

export type PokemonTier = 'S' | 'A' | 'B';

export type PokemonArchetype = 'Aggro' | 'Tempo' | 'Midrange' | 'Control' | 'Combo';

export interface PokemonCardEntry {
  name: string;
  quantity: number;
  setCode?: string;
  cardNumber?: string;
}

export interface PokemonDecklist {
  pokemon: PokemonCardEntry[];
  trainers: PokemonCardEntry[];
  energy: PokemonCardEntry[];
}

export interface PokemonDeck {
  id: string;
  slug: string;
  name: string;
  tier: PokemonTier;
  metaPercentage: string;
  metaCount: number;
  imageUrl: string;
  types: PokemonEnergyType[];
  archetypeType: PokemonArchetype;
  eventBadge?: string;
  gameplan: string;
  description: string;
  decklistUrl?: string;
  decklistSource?: string;
  keyCards: string[];
  decklist: PokemonDecklist;
  maybeboard?: MaybeboardCard[];
  proTips?: string[];
  matchups: MatchupPlan[];
}
