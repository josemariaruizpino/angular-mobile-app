import { Injectable, computed, inject, signal } from '@angular/core';
import { CyberpunkColor, CyberpunkDeck } from '../models/cyberpunk.model';
import cyberpunkDecksData from '../data/cyberpunk-decks.json';
import cyberpunkEnMap from '../data/content-en/cyberpunk.en.json';
import { LanguageService } from './language.service';
import {
  ContentTranslationMap,
  localizeMatchups,
  localizeMaybeboard,
  localizeTips,
  trContent
} from '../utils/localize-content';

const RAW_DECKS = cyberpunkDecksData as CyberpunkDeck[];
const EN_MAP = cyberpunkEnMap as ContentTranslationMap;

function localizeCyberpunkDeck(deck: CyberpunkDeck): CyberpunkDeck {
  return {
    ...deck,
    winCondition: trContent(deck.winCondition, EN_MAP) ?? deck.winCondition,
    description: trContent(deck.description, EN_MAP) ?? deck.description,
    proTips: localizeTips(deck.proTips, EN_MAP),
    maybeboard: localizeMaybeboard(deck.maybeboard, EN_MAP),
    matchups: localizeMatchups(deck.matchups, EN_MAP)
  };
}

@Injectable({
  providedIn: 'root'
})
export class CyberpunkService {
  private readonly lang = inject(LanguageService);

  readonly searchQuery = signal<string>('');
  readonly filterArchetype = signal<string>('all');
  readonly filterColor = signal<CyberpunkColor | 'all'>('all');

  readonly decks = computed<CyberpunkDeck[]>(() =>
    this.lang.lang() === 'en' ? RAW_DECKS.map(localizeCyberpunkDeck) : RAW_DECKS
  );

  readonly filteredDecks = computed(() => {
    const query = this.searchQuery().toLowerCase().trim();
    const type = this.filterArchetype();
    const color = this.filterColor();

    return this.decks().filter((deck) => {
      const matchesType = type === 'all' || deck.archetypeType.toLowerCase() === type.toLowerCase();
      const matchesColor = color === 'all' || deck.colors.includes(color);
      const matchesQuery =
        !query ||
        deck.name.toLowerCase().includes(query) ||
        deck.shortName.toLowerCase().includes(query) ||
        deck.ramCode.toLowerCase().includes(query) ||
        deck.description.toLowerCase().includes(query) ||
        deck.colors.some((c) => c.toLowerCase().includes(query)) ||
        deck.keyCards.some((k) => k.toLowerCase().includes(query)) ||
        deck.decklist.legends.some((l) => l.toLowerCase().includes(query));

      return matchesType && matchesColor && matchesQuery;
    });
  });

  getDeckBySlug(slug: string): CyberpunkDeck | undefined {
    return this.decks().find((deck) => deck.slug === slug);
  }

  setSearch(query: string): void {
    this.searchQuery.set(query);
  }

  setFilter(type: string): void {
    this.filterArchetype.set(type);
  }

  setColor(color: CyberpunkColor | 'all'): void {
    this.filterColor.set(color);
  }
}
