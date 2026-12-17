import { TestBed } from '@angular/core/testing';
import MAGIC_DECKLISTS_RAW from '../data/magic-decklists.json';
import MAGIC_VARIANTS_RAW from '../data/magic-decklist-variants.json';
import { MagicDecklist } from '../models/sideboard.model';
import { MagicCardImagesService, normalizeMagicCardKey } from './magic-card-images.service';
import { SideboardService } from './sideboard.service';

const MAGIC_DECKLISTS = MAGIC_DECKLISTS_RAW as Record<string, MagicDecklist>;
const MAGIC_VARIANTS = MAGIC_VARIANTS_RAW as unknown as Record<string, MagicDecklist[]>;

describe('MagicCardImagesService & Magic Decklists', () => {
  let service: MagicCardImagesService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(MagicCardImagesService);
  });

  it('should have decklists with 100% Scryfall image coverage', () => {
    const slugs = Object.keys(MAGIC_DECKLISTS);
    expect(slugs.length).toBeGreaterThanOrEqual(30);

    const missing: string[] = [];
    for (const slug of slugs) {
      const dl = MAGIC_DECKLISTS[slug];
      const allCards = [
        ...dl.creatures,
        ...dl.planeswalkers,
        ...dl.instants,
        ...dl.sorceries,
        ...dl.artifacts,
        ...dl.enchantments,
        ...dl.lands,
        ...dl.sideboard
      ];
      for (const card of allCards) {
        if (!service.getCardImage(card.name)?.url) {
          missing.push(`${slug}: ${card.name}`);
        }
      }
    }

    expect(missing).toEqual([]);
  });

  it('should manage hover and pinned preview state cleanly', () => {
    service.showHover('Lightning Bolt', 100, 120);
    expect(service.preview()?.name).toBe('Lightning Bolt');
    expect(service.preview()?.pinned).toBeFalse();

    service.hideHover();
    expect(service.preview()).toBeNull();

    service.pinPreview('Lightning Bolt');
    expect(service.preview()?.pinned).toBeTrue();
    service.hideHover();
    expect(service.preview()?.pinned).toBeTrue();

    service.clear();
    expect(service.preview()).toBeNull();
  });

  it('should never recommend the same card in both IN and OUT for any Magic matchup', () => {
    const sideboardService = TestBed.inject(SideboardService);
    const overlaps: string[] = [];

    for (const deck of sideboardService.decks()) {
      for (const matchup of deck.matchups) {
        const inKeys = new Set(matchup.inCards.map((c) => normalizeMagicCardKey(c.cardName)));
        for (const outCard of matchup.outCards) {
          if (inKeys.has(normalizeMagicCardKey(outCard.cardName))) {
            overlaps.push(`${deck.slug} vs ${matchup.vsDeckName}: ${outCard.cardName}`);
          }
        }
      }
    }

    expect(overlaps).toEqual([]);
  });

  it('should have unique slugs for every Magic deck across all formats', () => {
    const sideboardService = TestBed.inject(SideboardService);
    const slugs = sideboardService.decks().map((d) => d.slug);
    const unique = new Set(slugs);
    expect(unique.size).toBe(slugs.length);
    expect(slugs).toContain('flicker-tron');
    expect(slugs).toContain('monster-tron');
  });

  it('should provide valid alternative tournament decklist versions for Magic archetypes', () => {
    const slugs = Object.keys(MAGIC_VARIANTS);
    expect(slugs.length).toBeGreaterThanOrEqual(1);
    expect(MAGIC_VARIANTS['mono-red-madness']?.length).toBeGreaterThanOrEqual(2);

    for (const slug of slugs) {
      for (const variant of MAGIC_VARIANTS[slug]) {
        const mainCount = [
          ...variant.creatures,
          ...variant.planeswalkers,
          ...variant.instants,
          ...variant.sorceries,
          ...variant.artifacts,
          ...variant.enchantments,
          ...variant.lands
        ].reduce((acc, c) => acc + c.quantity, 0);
        expect(mainCount).toBeGreaterThanOrEqual(60);
        expect(variant.event).toBeTruthy();
        expect(variant.sourceUrl).toContain('mtggoldfish.com/deck/');
      }
    }
  });
});
