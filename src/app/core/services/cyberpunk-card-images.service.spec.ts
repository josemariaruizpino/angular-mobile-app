import { TestBed } from '@angular/core/testing';
import { CyberpunkCardImagesService } from './cyberpunk-card-images.service';
import { CyberpunkService } from './cyberpunk.service';

describe('CyberpunkCardImagesService', () => {
  let imagesService: CyberpunkCardImagesService;
  let cyberpunkService: CyberpunkService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    imagesService = TestBed.inject(CyberpunkCardImagesService);
    cyberpunkService = TestBed.inject(CyberpunkService);
  });

  it('should resolve card images for 100% of cards in all Cyberpunk decklists', () => {
    const missing: string[] = [];

    for (const deck of cyberpunkService.decks()) {
      const dl = deck.decklist;
      for (const legend of dl.legends) {
        if (!imagesService.getCardImage(legend)) {
          missing.push(`${deck.slug}:legend:${legend}`);
        }
      }
      const allCards = [...dl.units, ...dl.gears, ...dl.programs, ...dl.sideboard];
      for (const card of allCards) {
        if (!imagesService.getCardImage(card.name)) {
          missing.push(`${deck.slug}:${card.name}`);
        }
      }
    }

    expect(missing).withContext(`Missing card images: ${missing.join(', ')}`).toEqual([]);
  });

  it('should manage hover and pinned card preview state', () => {
    const firstLegend = cyberpunkService.decks()[0].decklist.legends[0];
    imagesService.showHover(firstLegend, 120, 200);
    expect(imagesService.activePreview()?.name).toBe(firstLegend);
    expect(imagesService.activePreview()?.pinned).toBeFalse();

    imagesService.pinPreview(firstLegend);
    expect(imagesService.activePreview()?.pinned).toBeTrue();

    imagesService.clear();
    expect(imagesService.activePreview()).toBeNull();
  });
});
