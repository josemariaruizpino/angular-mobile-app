import { MatchupPlan, MaybeboardCard } from './sideboard.model';

export type CyberpunkColor = 'Red' | 'Blue' | 'Green' | 'Yellow';

export type CyberpunkTier = 'S' | 'A' | 'B';

export type CyberpunkArchetype = 'Aggro' | 'Tempo' | 'Midrange' | 'Control' | 'Combo';

export interface CyberpunkCardEntry {
  name: string;
  quantity: number;
}

export interface CyberpunkDecklist {
  legends: string[];
  units: CyberpunkCardEntry[];
  gears: CyberpunkCardEntry[];
  programs: CyberpunkCardEntry[];
  sideboard: CyberpunkCardEntry[];
}

export interface CyberpunkDeck {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  tier: CyberpunkTier;
  metaPercentage: string;
  metaCount: number;
  imageUrl: string;
  colors: CyberpunkColor[];
  ramCode: string;
  archetypeType: CyberpunkArchetype;
  legendsSummary: string;
  winCondition: string;
  description: string;
  decklistUrl?: string;
  decklistSource?: string;
  keyCards: string[];
  sideboardCards: string[];
  decklist: CyberpunkDecklist;
  maybeboard?: MaybeboardCard[];
  proTips?: string[];
  matchups: MatchupPlan[];
}
