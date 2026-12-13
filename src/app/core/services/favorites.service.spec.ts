import { TestBed } from '@angular/core/testing';
import { FavoritesService, buildFavoriteId } from './favorites.service';

describe('FavoritesService', () => {
  let service: FavoritesService;

  beforeEach(() => {
    localStorage.removeItem('fdp_favorites_guest');
    TestBed.configureTestingModule({});
    service = TestBed.inject(FavoritesService);
  });

  afterEach(() => {
    localStorage.removeItem('fdp_favorites_guest');
  });

  it('should start with an empty list', () => {
    expect(service.count()).toBe(0);
    expect(service.favorites()).toEqual([]);
  });

  it('should toggle favorites on and off and persist to localStorage', () => {
    const added = service.toggleFavorite({
      game: 'magic',
      slug: 'mono-red-madness',
      name: 'Mono Red Madness',
      subtitle: 'Pauper · Aggro',
      route: '/sideboard/mono-red-madness'
    });

    expect(added).toBeTrue();
    expect(service.count()).toBe(1);
    expect(service.isFavorite('magic', 'mono-red-madness')).toBeTrue();
    expect(service.countByGame().magic).toBe(1);

    const raw = localStorage.getItem('fdp_favorites_guest');
    expect(raw).toContain('mono-red-madness');

    const removed = service.toggleFavorite({
      game: 'magic',
      slug: 'mono-red-madness',
      name: 'Mono Red Madness',
      subtitle: 'Pauper · Aggro',
      route: '/sideboard/mono-red-madness'
    });

    expect(removed).toBeFalse();
    expect(service.count()).toBe(0);
    expect(service.isFavorite('magic', 'mono-red-madness')).toBeFalse();
  });

  it('should track counts across multiple games independently', () => {
    service.toggleFavorite({
      game: 'riftbound',
      slug: 'irelia',
      name: 'Irelia',
      subtitle: 'Tier S · Aggro',
      route: '/riftbound/irelia'
    });
    service.toggleFavorite({
      game: 'pokemon',
      slug: 'dragapult-ex',
      name: 'Dragapult ex',
      subtitle: 'Tier S · Midrange',
      route: '/pokemon/dragapult-ex'
    });

    expect(service.count()).toBe(2);
    expect(service.countByGame().riftbound).toBe(1);
    expect(service.countByGame().pokemon).toBe(1);
    expect(service.countByGame().lorcana).toBe(0);

    service.removeFavorite(buildFavoriteId('riftbound', 'irelia'));
    expect(service.count()).toBe(1);
    expect(service.isFavorite('riftbound', 'irelia')).toBeFalse();
    expect(service.isFavorite('pokemon', 'dragapult-ex')).toBeTrue();
  });
});
