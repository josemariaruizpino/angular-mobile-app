import { TestBed } from '@angular/core/testing';
import { PokemonService } from './pokemon.service';

describe('PokemonService', () => {
  let service: PokemonService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(PokemonService);
  });

  it('should load at least 12 Standard Pokémon TCG decks', () => {
    expect(service.decks().length).toBeGreaterThanOrEqual(12);
  });

  it('should provide exact 60-card decklists and at least 10 matchups per deck', () => {
    for (const deck of service.decks()) {
      const dl = deck.decklist;
      const total =
        dl.pokemon.reduce((a, c) => a + c.quantity, 0) +
        dl.trainers.reduce((a, c) => a + c.quantity, 0) +
        dl.energy.reduce((a, c) => a + c.quantity, 0);
      expect(total).withContext(`${deck.slug} total cards`).toBe(60);
      expect(deck.types.length).withContext(`${deck.slug} types`).toBeGreaterThanOrEqual(1);
      expect(deck.matchups.length).withContext(`${deck.slug} matchups`).toBeGreaterThanOrEqual(10);
    }
  });

  it('should filter decks by energy type and search query', () => {
    service.setEnergyType('Psychic');
    expect(service.filteredDecks().length).toBeGreaterThan(0);
    expect(service.filteredDecks().every((d) => d.types.includes('Psychic'))).toBeTrue();

    service.setEnergyType('all');
    service.setSearch('Dragapult');
    expect(service.filteredDecks().length).toBeGreaterThan(0);
    service.setSearch('');
  });
});
