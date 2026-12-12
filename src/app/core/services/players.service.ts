import { Injectable, computed, inject, signal } from '@angular/core';
import { Player } from '../models/player.model';
import { LanguageService } from './language.service';

const PLAYERS_ES: Player[] = [
  {
    id: 'jose-maria-ruiz',
    slug: 'jose-maria-ruiz',
    name: 'Jose Maria Ruiz',
    alias: 'josefvck',
    bio: 'Jugador competitivo de Magic: The Gathering Pauper y Magic Online (MOL).',
    location: 'Madrid',
    favoriteDecks: ['CAW Gates', 'Grixis Affinity', 'Blue Terror'],
    links: [
      {
        title: 'Historial de Torneos y Mazos',
        url: 'https://mtgdecks.net/players/jose-maria-ruiz-pino',
        platform: 'mtgdecks',
        badge: 'MTGDecks',
        description: 'Registro de torneos presenciales y online, mazos jugados, victorias y estadísticas competitivas.'
      },
      {
        title: 'Perfil & Trofeos MOL (Magic Online)',
        url: 'https://www.mtggoldfish.com/player/josefvck',
        platform: 'mtggoldfish',
        badge: 'MOL / MTGGoldfish',
        description: 'Historial de ligas 5-0, challenges y listas publicadas en Magic Online bajo el usuario josefvck.'
      }
    ]
  },
  {
    id: 'andres-sanchez',
    slug: 'andres-sanchez',
    name: 'Andrés Sánchez',
    alias: 'ByeMan',
    bio: 'Piloto competitivo y referente en arquetipos pensantes de Pauper.',
    location: 'Madrid',
    favoriteDecks: ['Jund Wildfire', 'Gardens', 'Spy Combo'],
    links: [
      {
        title: 'Historial de Torneos y Mazos',
        url: 'https://mtgdecks.net/players/andres-sanchez-chamorro',
        platform: 'mtgdecks',
        badge: 'MTGDecks',
        description: 'Registro de torneos presenciales y online, mazos jugados, victorias y estadísticas competitivas.'
      }
    ]
  },
  {
    id: 'alejandro-ramos',
    slug: 'alejandro-ramos',
    name: 'Alejandro Ramos',
    alias: 'Lale14',
    bio: 'Maestro de perezosos y combador profesional.',
    location: 'Málaga',
    favoriteDecks: ['Ruby Storm', 'Esper Affinity'],
    links: [
      {
        title: 'Historial de Torneos y Mazos',
        url: 'https://mtgdecks.net/players/alejandro-ramos-de-la-vega',
        platform: 'mtgdecks',
        badge: 'MTGDecks',
        description: 'Registro de torneos presenciales y online, mazos jugados, victorias y estadísticas competitivas.'
      },
      {
        title: 'Perfil & Trofeos MOL (Magic Online)',
        url: 'https://www.mtggoldfish.com/player/Lale14',
        platform: 'mtggoldfish',
        badge: 'MOL / MTGGoldfish',
        description: 'Historial de ligas 5-0, challenges y listas publicadas en Magic Online bajo el usuario Lale14.'
      }
    ]
  }
];

const PLAYERS_EN: Player[] = [
  {
    id: 'jose-maria-ruiz',
    slug: 'jose-maria-ruiz',
    name: 'Jose Maria Ruiz',
    alias: 'josefvck',
    bio: 'Competitive Magic: The Gathering Pauper and Magic Online (MTGO) player.',
    location: 'Madrid',
    favoriteDecks: ['CAW Gates', 'Grixis Affinity', 'Blue Terror'],
    links: [
      {
        title: 'Tournament History & Decklists',
        url: 'https://mtgdecks.net/players/jose-maria-ruiz-pino',
        platform: 'mtgdecks',
        badge: 'MTGDecks',
        description: 'Record of tabletop and online tournaments, decks piloted, wins and competitive stats.'
      },
      {
        title: 'MTGO Profile & Trophies (Magic Online)',
        url: 'https://www.mtggoldfish.com/player/josefvck',
        platform: 'mtggoldfish',
        badge: 'MTGO / MTGGoldfish',
        description: 'History of 5-0 leagues, challenges and published Magic Online decklists under josefvck.'
      }
    ]
  },
  {
    id: 'andres-sanchez',
    slug: 'andres-sanchez',
    name: 'Andrés Sánchez',
    alias: 'ByeMan',
    bio: 'Competitive pilot and specialist in decision-intensive Pauper archetypes.',
    location: 'Madrid',
    favoriteDecks: ['Jund Wildfire', 'Gardens', 'Spy Combo'],
    links: [
      {
        title: 'Tournament History & Decklists',
        url: 'https://mtgdecks.net/players/andres-sanchez-chamorro',
        platform: 'mtgdecks',
        badge: 'MTGDecks',
        description: 'Record of tabletop and online tournaments, decks piloted, wins and competitive stats.'
      }
    ]
  },
  {
    id: 'alejandro-ramos',
    slug: 'alejandro-ramos',
    name: 'Alejandro Ramos',
    alias: 'Lale14',
    bio: 'Sloth master and dedicated combo specialist.',
    location: 'Málaga',
    favoriteDecks: ['Ruby Storm', 'Esper Affinity'],
    links: [
      {
        title: 'Tournament History & Decklists',
        url: 'https://mtgdecks.net/players/alejandro-ramos-de-la-vega',
        platform: 'mtgdecks',
        badge: 'MTGDecks',
        description: 'Record of tabletop and online tournaments, decks piloted, wins and competitive stats.'
      },
      {
        title: 'MTGO Profile & Trophies (Magic Online)',
        url: 'https://www.mtggoldfish.com/player/Lale14',
        platform: 'mtggoldfish',
        badge: 'MTGO / MTGGoldfish',
        description: 'History of 5-0 leagues, challenges and published Magic Online decklists under Lale14.'
      }
    ]
  }
];

@Injectable({
  providedIn: 'root'
})
export class PlayersService {
  private readonly lang = inject(LanguageService);

  readonly searchQuery = signal<string>('');
  readonly players = computed<Player[]>(() => (this.lang.lang() === 'en' ? PLAYERS_EN : PLAYERS_ES));

  readonly filteredPlayers = computed(() => {
    const query = this.searchQuery().toLowerCase().trim();
    const list = this.players();
    if (!query) {
      return list;
    }
    return list.filter((p) =>
      p.name.toLowerCase().includes(query) ||
      (p.alias && p.alias.toLowerCase().includes(query)) ||
      (p.bio && p.bio.toLowerCase().includes(query)) ||
      (p.favoriteDecks && p.favoriteDecks.some((d) => d.toLowerCase().includes(query)))
    );
  });

  getPlayerBySlug(slug: string): Player | undefined {
    return this.players().find((p) => p.slug === slug);
  }

  setSearch(query: string): void {
    this.searchQuery.set(query);
  }
}
