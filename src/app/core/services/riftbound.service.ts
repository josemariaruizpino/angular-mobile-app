import { Injectable, computed, signal } from '@angular/core';
import { RiftboundDeck, RiftboundDomain } from '../models/riftbound.model';
import riftboundDecksData from '../data/riftbound-decks.json';

@Injectable({
  providedIn: 'root'
})
export class RiftboundService {
  private readonly _decks = signal<RiftboundDeck[]>(riftboundDecksData as RiftboundDeck[]);

  readonly searchQuery = signal<string>('');
  readonly filterArchetype = signal<string>('all');
  readonly filterDomain = signal<RiftboundDomain | 'all'>('all');

  readonly decks = this._decks.asReadonly();

  readonly filteredDecks = computed(() => {
    const query = this.searchQuery().toLowerCase().trim();
    const type = this.filterArchetype();
    const domain = this.filterDomain();

    return this._decks().filter((deck) => {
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
    return this._decks().find((deck) => deck.slug === slug);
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
