import { Injectable, computed, signal } from '@angular/core';
import { CyberpunkColor, CyberpunkDeck } from '../models/cyberpunk.model';
import cyberpunkDecksData from '../data/cyberpunk-decks.json';

@Injectable({
  providedIn: 'root'
})
export class CyberpunkService {
  private readonly _decks = signal<CyberpunkDeck[]>(cyberpunkDecksData as CyberpunkDeck[]);

  readonly searchQuery = signal<string>('');
  readonly filterArchetype = signal<string>('all');
  readonly filterColor = signal<CyberpunkColor | 'all'>('all');

  readonly decks = this._decks.asReadonly();

  readonly filteredDecks = computed(() => {
    const query = this.searchQuery().toLowerCase().trim();
    const type = this.filterArchetype();
    const color = this.filterColor();

    return this._decks().filter((deck) => {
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
    return this._decks().find((deck) => deck.slug === slug);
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
