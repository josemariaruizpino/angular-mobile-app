import { Injectable, computed, signal } from '@angular/core';
import { LorcanaDeck, LorcanaInk } from '../models/lorcana.model';
import lorcanaDecksData from '../data/lorcana-decks.json';

@Injectable({
  providedIn: 'root'
})
export class LorcanaService {
  private readonly _decks = signal<LorcanaDeck[]>(lorcanaDecksData as LorcanaDeck[]);

  readonly searchQuery = signal<string>('');
  readonly filterArchetype = signal<string>('all');
  readonly filterInk = signal<LorcanaInk | 'all'>('all');

  readonly decks = this._decks.asReadonly();

  readonly filteredDecks = computed(() => {
    const query = this.searchQuery().toLowerCase().trim();
    const type = this.filterArchetype();
    const ink = this.filterInk();

    return this._decks().filter((deck) => {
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
    return this._decks().find((deck) => deck.slug === slug);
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
