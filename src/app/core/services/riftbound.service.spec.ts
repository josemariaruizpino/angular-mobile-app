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

  it('should ensure every Riftbound champion has at least 10 matchups and a complete decklist', () => {
    const decks = service.decks();
    expect(decks.length).toBeGreaterThanOrEqual(20);
    expect(decks.every((d) => d.matchups.length >= 10)).toBeTrue();
    expect(
      decks.every(
        (d) =>
          !!d.decklist &&
          d.decklist.units.length > 0 &&
          d.decklist.battlefields.length === 3 &&
          d.decklist.runes.length > 0 &&
          d.decklist.sideboard.length > 0
      )
    ).toBeTrue();
  });

  it('should not contain any banned Standard Constructed cards or battlefields', () => {
    const bannedKeys = new Set([
      'rivenbrokenblade',
      'nocturnehorrifying',
      'zhonyashourglass',
      'stellacornherder',
      'rhasathesunderer',
      'brynhirthundersong',
      'dazzlingaurora',
      'baitedhook',
      'ekkorecurrent',
      'stackeddeck',
      'stealthypursuer',
      'calledshot',
      'dravenvanquisher',
      'fightorflight',
      'scrapheap',
      'emperorsdais',
      'starspring',
      'thearenasgreatest',
      'aspirantsclimb',
      'thedreamingtree',
      'obeliskofpower',
      'reaversrow'
    ]);
    const normalize = (s: string) =>
      s
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '');

    const violations: string[] = [];
    for (const deck of service.decks()) {
      const dl = deck.decklist;
      const allNames = [
        ...deck.keyCards,
        ...deck.sideboardCards,
        ...deck.battlefields,
        ...(dl
          ? [
              dl.champion,
              ...dl.units.map((c) => c.name),
              ...dl.spells.map((c) => c.name),
              ...dl.gears.map((c) => c.name),
              ...dl.battlefields.map((c) => c.name),
              ...dl.sideboard.map((c) => c.name)
            ]
          : [])
      ];
      for (const name of allNames) {
        if (bannedKeys.has(normalize(name))) {
          violations.push(`${deck.champion}: ${name}`);
        }
      }
    }
    expect(violations).toEqual([]);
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
