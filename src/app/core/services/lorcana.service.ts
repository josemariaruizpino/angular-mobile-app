import { Injectable, computed, inject, signal } from '@angular/core';
import { LorcanaDeck, LorcanaInk } from '../models/lorcana.model';
import lorcanaDecksData from '../data/lorcana-decks.json';
import lorcanaEnMap from '../data/content-en/lorcana.en.json';
import { LanguageService } from './language.service';
import {
  ContentTranslationMap,
  localizeMatchups,
  localizeMaybeboard,
  localizeTips,
  trContent
} from '../utils/localize-content';

const RAW_DECKS = lorcanaDecksData as LorcanaDeck[];
const EN_MAP = lorcanaEnMap as ContentTranslationMap;

function localizeLorcanaDeck(deck: LorcanaDeck): LorcanaDeck {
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
export class LorcanaService {
  private readonly lang = inject(LanguageService);

  readonly searchQuery = signal<string>('');
  readonly filterArchetype = signal<string>('all');
  readonly filterInk = signal<LorcanaInk | 'all'>('all');

  readonly decks = computed<LorcanaDeck[]>(() =>
    this.lang.lang() === 'en' ? RAW_DECKS.map(localizeLorcanaDeck) : RAW_DECKS
  );

  readonly filteredDecks = computed(() => {
    const query = this.searchQuery().toLowerCase().trim();
    const type = this.filterArchetype();
    const ink = this.filterInk();

    return this.decks().filter((deck) => {
      const matchesType = type === 'all' || deck.archetypeType.toLowerCase() === type.toLowerCase();
      const matchesInk = ink === 'all' || deck.inks.includes(ink);
      const matchesQuery =
        !query ||
        deck.name.toLowerCase().includes(query) ||
        deck.description.toLowerCase().includes(query) ||
        deck.inks.some((i) => i.toLowerCase().includes(query)) ||
        deck.keyCards.some((k) => k.toLowerCase().includes(query)) ||
        (deck.eventBadge?.toLowerCase().includes(query) ?? false);

      return matchesType && matchesInk && matchesQuery;
    });
  });

  getDeckBySlug(slug: string): LorcanaDeck | undefined {
    return this.decks().find((deck) => deck.slug === slug);
  }

  setSearch(query: string): void {
    this.searchQuery.set(query);
  }

  setFilter(type: string): void {
    this.filterArchetype.set(type);
  }

  setInk(ink: LorcanaInk | 'all'): void {
    this.filterInk.set(ink);
  }
}
