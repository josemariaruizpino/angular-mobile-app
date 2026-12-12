import { Injectable, computed, inject, signal } from '@angular/core';
import { PokemonDeck, PokemonEnergyType } from '../models/pokemon.model';
import pokemonDecksData from '../data/pokemon-decks.json';
import pokemonEnMap from '../data/content-en/pokemon.en.json';
import { LanguageService } from './language.service';
import {
  ContentTranslationMap,
  localizeMatchups,
  localizeMaybeboard,
  localizeTips,
  trContent
} from '../utils/localize-content';

const RAW_DECKS = pokemonDecksData as PokemonDeck[];
const EN_MAP = pokemonEnMap as ContentTranslationMap;

function localizePokemonDeck(deck: PokemonDeck): PokemonDeck {
  return {
    ...deck,
    eventBadge: trContent(deck.eventBadge, EN_MAP),
    gameplan: trContent(deck.gameplan, EN_MAP) ?? deck.gameplan,
    description: trContent(deck.description, EN_MAP) ?? deck.description,
    proTips: localizeTips(deck.proTips, EN_MAP),
    maybeboard: localizeMaybeboard(deck.maybeboard, EN_MAP),
    matchups: localizeMatchups(deck.matchups, EN_MAP)
  };
}

@Injectable({
  providedIn: 'root'
})
export class PokemonService {
  private readonly lang = inject(LanguageService);

  readonly searchQuery = signal<string>('');
  readonly filterArchetype = signal<string>('all');
  readonly filterType = signal<PokemonEnergyType | 'all'>('all');

  readonly decks = computed<PokemonDeck[]>(() =>
    this.lang.lang() === 'en' ? RAW_DECKS.map(localizePokemonDeck) : RAW_DECKS
  );

  readonly filteredDecks = computed(() => {
    const query = this.searchQuery().toLowerCase().trim();
    const arch = this.filterArchetype();
    const energy = this.filterType();

    return this.decks().filter((deck) => {
      const matchesArch = arch === 'all' || deck.archetypeType.toLowerCase() === arch.toLowerCase();
      const matchesEnergy = energy === 'all' || deck.types.includes(energy);
      const matchesQuery =
        !query ||
        deck.name.toLowerCase().includes(query) ||
        deck.description.toLowerCase().includes(query) ||
        deck.types.some((t) => t.toLowerCase().includes(query)) ||
        deck.keyCards.some((k) => k.toLowerCase().includes(query)) ||
        (deck.eventBadge?.toLowerCase().includes(query) ?? false);

      return matchesArch && matchesEnergy && matchesQuery;
    });
  });

  getDeckBySlug(slug: string): PokemonDeck | undefined {
    return this.decks().find((deck) => deck.slug === slug);
  }

  setSearch(query: string): void {
    this.searchQuery.set(query);
  }

  setFilter(type: string): void {
    this.filterArchetype.set(type);
  }

  setEnergyType(energy: PokemonEnergyType | 'all'): void {
    this.filterType.set(energy);
  }
}
