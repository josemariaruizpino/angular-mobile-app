import { Injectable, computed, inject, signal } from '@angular/core';
import { RiftboundDeck, RiftboundDomain } from '../models/riftbound.model';
import riftboundDecksData from '../data/riftbound-decks.json';
import riftboundEnMap from '../data/content-en/riftbound.en.json';
import { LanguageService } from './language.service';
import {
  ContentTranslationMap,
  localizeMatchups,
  localizeMaybeboard,
  localizeTips,
  trContent
} from '../utils/localize-content';

const RAW_DECKS = riftboundDecksData as RiftboundDeck[];
const EN_MAP = riftboundEnMap as ContentTranslationMap;

function localizeRiftboundDeck(deck: RiftboundDeck): RiftboundDeck {
  return {
    ...deck,
    legendAbility: trContent(deck.legendAbility, EN_MAP) ?? deck.legendAbility,
    description: trContent(deck.description, EN_MAP) ?? deck.description,
    decklistEvent: trContent(deck.decklistEvent, EN_MAP),
    proTips: localizeTips(deck.proTips, EN_MAP),
    maybeboard: localizeMaybeboard(deck.maybeboard, EN_MAP),
    matchups: localizeMatchups(deck.matchups, EN_MAP)
  };
}

@Injectable({
  providedIn: 'root'
})
export class RiftboundService {
  private readonly lang = inject(LanguageService);

  readonly searchQuery = signal<string>('');
  readonly filterArchetype = signal<string>('all');
  readonly filterDomain = signal<RiftboundDomain | 'all'>('all');

  readonly decks = computed<RiftboundDeck[]>(() =>
    this.lang.lang() === 'en' ? RAW_DECKS.map(localizeRiftboundDeck) : RAW_DECKS
  );

  readonly filteredDecks = computed(() => {
    const query = this.searchQuery().toLowerCase().trim();
    const type = this.filterArchetype();
    const domain = this.filterDomain();

    return this.decks().filter((deck) => {
      const matchesType = type === 'all' || deck.archetypeType.toLowerCase() === type.toLowerCase();
      const matchesDomain = domain === 'all' || deck.domains.includes(domain);
      const matchesQuery =
        !query ||
        deck.name.toLowerCase().includes(query) ||
        deck.champion.toLowerCase().includes(query) ||
        deck.description.toLowerCase().includes(query) ||
        deck.domains.some((d) => d.toLowerCase().includes(query)) ||
        deck.keyCards.some((k) => k.toLowerCase().includes(query)) ||
        deck.battlefields.some((b) => b.toLowerCase().includes(query));

      return matchesType && matchesDomain && matchesQuery;
    });
  });

  getDeckBySlug(slug: string): RiftboundDeck | undefined {
    return this.decks().find((deck) => deck.slug === slug);
  }

  setSearch(query: string): void {
    this.searchQuery.set(query);
  }

  setFilter(type: string): void {
    this.filterArchetype.set(type);
  }

  setDomain(domain: RiftboundDomain | 'all'): void {
    this.filterDomain.set(domain);
  }
}
