import { TestBed } from '@angular/core/testing';
import { LorcanaCardImagesService } from './lorcana-card-images.service';
import { LorcanaService } from './lorcana.service';

describe('LorcanaCardImagesService', () => {
  let imagesService: LorcanaCardImagesService;
  let lorcanaService: LorcanaService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    imagesService = TestBed.inject(LorcanaCardImagesService);
    lorcanaService = TestBed.inject(LorcanaService);
  });

  it('should resolve official Ravensburger images for 100% of cards in all Lorcana decklists', () => {
    const missing: string[] = [];

    for (const deck of lorcanaService.decks()) {
      const dl = deck.decklist;
      const allCards = [...dl.characters, ...dl.actions, ...dl.items, ...dl.locations];
      for (const card of allCards) {
        if (!imagesService.getCardImage(card.name)) {
          missing.push(`${deck.slug}:${card.name}`);
        }
      }
    }

    expect(missing).withContext(`Missing Lorcana card images: ${missing.join(', ')}`).toEqual([]);
  });

  it('should manage hover and pinned card preview state', () => {
    const firstCard = lorcanaService.decks()[0].decklist.characters[0].name;
    imagesService.showHover(firstCard, 120, 200);
    expect(imagesService.activePreview()?.name).toBe(firstCard);
    expect(imagesService.activePreview()?.pinned).toBeFalse();

    imagesService.pinPreview(firstCard);
    expect(imagesService.activePreview()?.pinned).toBeTrue();

    imagesService.clear();
    expect(imagesService.activePreview()).toBeNull();
  });
});
