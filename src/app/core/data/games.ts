import { Game } from '../models/game.model';

export const GAMES: readonly Game[] = [
  {
    id: 'magic',
    name: 'Magic',
    description: 'Metagame, banquillos y jugadores.',
    path: '/magic',
    logo: 'images/games/magic.png',
    icon: 'images/games/magic-icon.png',
    tagline: 'Pauper · Modern · Standard · Pioneer'
  },
  {
    id: 'riftbound',
    name: 'Riftbound',
    description: 'Metagame, guías de leyendas y banquillos.',
    path: '/riftbound',
    logo: 'images/games/riftbound.png',
    icon: 'images/games/riftbound-icon.png',
    tagline: 'League of Legends TCG'
  },
  {
    id: 'cyberpunk',
    name: 'Cyberpunk',
    description: 'Arquetipos de Night City, Legends, listas y banquillos.',
    path: '/cyberpunk',
    logo: 'images/games/cyberpunk.png',
    icon: 'images/games/cyberpunk-icon.png',
    tagline: 'Cyberpunk Trading Card Game'
  },
  {
    id: 'lorcana',
    name: 'Lorcana',
    description: 'Core Constructed, mazos campeones, listas y mulligan.',
    path: '/lorcana',
    logo: 'images/games/lorcana.png',
    icon: 'images/games/lorcana-icon.png',
    tagline: 'Disney Lorcana TCG'
  },
  {
    id: 'pokemon',
    name: 'Pokémon',
    description: 'Metagame Standard, listas ganadoras y exportación PTCGL.',
    path: '/pokemon',
    logo: 'images/games/pokemon.png',
    icon: 'images/games/pokemon-icon.png',
    tagline: 'Pokémon Trading Card Game'
  }
];
