import { TestBed } from '@angular/core/testing';
import { CyberpunkService } from './cyberpunk.service';

describe('CyberpunkService', () => {
  let service: CyberpunkService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(CyberpunkService);
  });

  it('should load at least 10 competitive Cyberpunk TCG archetypes', () => {
    expect(service.decks().length).toBeGreaterThanOrEqual(10);
  });

  it('should provide 3 Legends, a complete Main Deck and at least 10 matchups per deck', () => {
    for (const deck of service.decks()) {
      expect(deck.decklist.legends.length).withContext(`${deck.slug} legends`).toBe(3);
      const mainCount =
        deck.decklist.units.reduce((a, c) => a + c.quantity, 0) +
        deck.decklist.gears.reduce((a, c) => a + c.quantity, 0) +
        deck.decklist.programs.reduce((a, c) => a + c.quantity, 0);
      expect(mainCount).withContext(`${deck.slug} main deck`).toBeGreaterThanOrEqual(35);
      expect(deck.matchups.length).withContext(`${deck.slug} matchups`).toBeGreaterThanOrEqual(10);
    }
  });

  it('should filter archetypes by RAM color and search query', () => {
    service.setColor('Blue');
    expect(service.filteredDecks().length).toBeGreaterThan(0);
    expect(service.filteredDecks().every((d) => d.colors.includes('Blue'))).toBeTrue();

    service.setColor('all');
    service.setSearch('Smasher');
    expect(service.filteredDecks().length).toBeGreaterThan(0);
    service.setSearch('');
  });
});
