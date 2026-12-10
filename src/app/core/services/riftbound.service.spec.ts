import { TestBed } from '@angular/core/testing';
import { RiftboundService } from './riftbound.service';

describe('RiftboundService', () => {
  let service: RiftboundService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(RiftboundService);
  });

  it('should be created and contain top Riftbound meta decks', () => {
    expect(service).toBeTruthy();
    expect(service.decks().length).toBeGreaterThanOrEqual(7);
  });

  it('should find Irelia, Blade Dancer by slug with full matchups and tips', () => {
    const irelia = service.getDeckBySlug('irelia-blade-dancer');
    expect(irelia).toBeDefined();
    expect(irelia?.champion).toBe('Irelia');
    expect(irelia?.domains).toEqual(['Calm', 'Chaos']);
    expect(irelia?.matchups.length).toBeGreaterThanOrEqual(6);
    expect(irelia?.proTips?.length).toBeGreaterThan(0);
    expect(irelia?.maybeboard?.length).toBeGreaterThan(0);
  });

  it('should filter decks by search query', () => {
    service.setSearch('Irelia');
    const filtered = service.filteredDecks();
    expect(filtered.length).toBe(1);
    expect(filtered[0].slug).toBe('irelia-blade-dancer');
  });

  it('should filter decks by domain', () => {
    service.setDomain('Fury');
    const filtered = service.filteredDecks();
    expect(filtered.length).toBeGreaterThan(0);
    expect(filtered.every((d) => d.domains.includes('Fury'))).toBeTrue();
  });

  it('should filter decks by archetype type', () => {
    service.setFilter('Control');
    const filtered = service.filteredDecks();
    expect(filtered.length).toBeGreaterThan(0);
    expect(filtered.every((d) => d.archetypeType === 'Control')).toBeTrue();
  });
});
