import { MatchupPlan, MaybeboardCard } from './sideboard.model';

export type LorcanaInk = 'Amber' | 'Amethyst' | 'Emerald' | 'Ruby' | 'Sapphire' | 'Steel';

export type LorcanaTier = 'S' | 'A' | 'B';

export type LorcanaArchetype = 'Aggro' | 'Tempo' | 'Midrange' | 'Control' | 'Combo';

export interface LorcanaCardEntry {
  name: string;
  quantity: number;
  inkable?: boolean;
}

export interface LorcanaDecklist {
  characters: LorcanaCardEntry[];
  actions: LorcanaCardEntry[];
  items: LorcanaCardEntry[];
  locations: LorcanaCardEntry[];
  uninkableCount: number;
}

export interface LorcanaDeck {
  id: string;
  slug: string;
  name: string;
  tier: LorcanaTier;
  metaPercentage: string;
  metaCount: number;
  imageUrl: string;
  inks: LorcanaInk[];
  archetypeType: LorcanaArchetype;
  eventBadge?: string;
  gameplan: string;
  description: string;
  decklistUrl?: string;
  decklistSource?: string;
  keyCards: string[];
  decklist: LorcanaDecklist;
  maybeboard?: MaybeboardCard[];
  proTips?: string[];
  matchups: MatchupPlan[];
}
