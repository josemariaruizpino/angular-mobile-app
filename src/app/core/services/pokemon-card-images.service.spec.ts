import { TestBed } from '@angular/core/testing';
import { PokemonCardImagesService } from './pokemon-card-images.service';
import { PokemonService } from './pokemon.service';

describe('PokemonCardImagesService', () => {
  let imagesService: PokemonCardImagesService;
  let pokemonService: PokemonService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    imagesService = TestBed.inject(PokemonCardImagesService);
    pokemonService = TestBed.inject(PokemonService);
  });

  it('should resolve Limitless CDN images for 100% of cards in all Pokémon decklists', () => {
    const missing: string[] = [];

    for (const deck of pokemonService.decks()) {
      const dl = deck.decklist;
      const allCards = [...dl.pokemon, ...dl.trainers, ...dl.energy];
      for (const card of allCards) {
        if (!imagesService.getCardImage(card.name)) {
          missing.push(`${deck.slug}:${card.name}`);
        }
      }
    }

    expect(missing).withContext(`Missing Pokémon card images: ${missing.join(', ')}`).toEqual([]);
  });

  it('should manage hover and pinned card preview state', () => {
    const firstCard = pokemonService.decks()[0].decklist.pokemon[0].name;
    imagesService.showHover(firstCard, 120, 200);
    expect(imagesService.activePreview()?.name).toBe(firstCard);
    expect(imagesService.activePreview()?.pinned).toBeFalse();

    imagesService.pinPreview(firstCard);
    expect(imagesService.activePreview()?.pinned).toBeTrue();

    imagesService.clear();
    expect(imagesService.activePreview()).toBeNull();
  });
});
