import { TestBed } from '@angular/core/testing';
import { LorcanaService } from './lorcana.service';

describe('LorcanaService', () => {
  let service: LorcanaService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(LorcanaService);
  });

  it('should load at least 10 Core Constructed Disney Lorcana decks', () => {
    expect(service.decks().length).toBeGreaterThanOrEqual(10);
  });

  it('should provide exact 60-card decklists and at least 10 matchups per deck', () => {
    for (const deck of service.decks()) {
      const dl = deck.decklist;
      const total =
        dl.characters.reduce((a, c) => a + c.quantity, 0) +
        dl.actions.reduce((a, c) => a + c.quantity, 0) +
        dl.items.reduce((a, c) => a + c.quantity, 0) +
        dl.locations.reduce((a, c) => a + c.quantity, 0);
      expect(total).withContext(`${deck.slug} total cards`).toBe(60);
      expect(deck.inks.length).withContext(`${deck.slug} inks`).toBeGreaterThanOrEqual(1);
      expect(deck.matchups.length).withContext(`${deck.slug} matchups`).toBeGreaterThanOrEqual(10);
    }
  });

  it('should filter decks by Ink color and search query', () => {
    service.setInk('Amber');
    expect(service.filteredDecks().length).toBeGreaterThan(0);
    expect(service.filteredDecks().every((d) => d.inks.includes('Amber'))).toBeTrue();

    service.setInk('all');
    service.setSearch('Songs');
    expect(service.filteredDecks().length).toBeGreaterThan(0);
    service.setSearch('');
  });
});
