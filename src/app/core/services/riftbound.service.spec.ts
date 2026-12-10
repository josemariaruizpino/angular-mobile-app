import { TestBed } from '@angular/core/testing';
import { RiftboundService } from './riftbound.service';

describe('RiftboundService', () => {
  let service: RiftboundService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(RiftboundService);
  });

  it('should be created and contain top Riftbound meta decks through Tier 2', () => {
    expect(service).toBeTruthy();
    expect(service.decks().length).toBeGreaterThanOrEqual(20);
  });

  it('should ensure every Riftbound champion has at least 10 matchups', () => {
    const decks = service.decks();
    expect(decks.length).toBeGreaterThanOrEqual(20);
    expect(decks.every((d) => d.matchups.length >= 10)).toBeTrue();
  });

  it('should include Tier 2 champions Rek\'Sai, Ezreal, and Nasus with full guides', () => {
    const reksai = service.getDeckBySlug('reksai-void-burrower');
    const ezreal = service.getDeckBySlug('ezreal-prodigal-explorer');
    const nasus = service.getDeckBySlug('nasus-curator-of-the-sands');

    expect(reksai).toBeDefined();
    expect(reksai?.domains).toEqual(['Fury', 'Order']);
    expect(reksai?.matchups.length).toBeGreaterThanOrEqual(3);

    expect(ezreal).toBeDefined();
    expect(ezreal?.domains).toEqual(['Chaos', 'Mind']);
    expect(ezreal?.matchups.length).toBeGreaterThanOrEqual(3);

    expect(nasus).toBeDefined();
    expect(nasus?.domains).toEqual(['Calm', 'Mind']);
    expect(nasus?.matchups.length).toBeGreaterThanOrEqual(3);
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
