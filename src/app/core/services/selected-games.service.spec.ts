import { TestBed } from '@angular/core/testing';
import { GAMES } from '../data/games';
import { SelectedGamesService } from './selected-games.service';

describe('SelectedGamesService', () => {
  let service: SelectedGamesService;

  beforeEach(() => {
    localStorage.removeItem('fdp_selected_games_guest');
    TestBed.configureTestingModule({});
    service = TestBed.inject(SelectedGamesService);
  });

  afterEach(() => {
    localStorage.removeItem('fdp_selected_games_guest');
  });

  it('should start with selection incomplete and fallback to all games in menu', () => {
    expect(service.hasCompletedSelection()).toBeFalse();
    expect(service.selectedIds()).toEqual([]);
    expect(service.selectedGames().length).toBe(GAMES.length);
  });

  it('should persist confirmed games and filter selectedGames for header', () => {
    service.confirmSelection(['riftbound', 'pokemon']);

    expect(service.hasCompletedSelection()).toBeTrue();
    expect(service.selectedIds()).toEqual(['riftbound', 'pokemon']);
    expect(service.selectedGames().map((g) => g.id)).toEqual(['riftbound', 'pokemon']);
    expect(service.defaultRoute()).toBe('/riftbound');
    expect(localStorage.getItem('fdp_selected_games_guest')).toContain('riftbound');
  });

  it('should ignore empty confirmation and reset cleanly on clearSelection', () => {
    service.confirmSelection([]);
    expect(service.hasCompletedSelection()).toBeFalse();

    service.confirmSelection(['magic']);
    expect(service.hasCompletedSelection()).toBeTrue();
    expect(service.defaultRoute()).toBe('/magic');

    service.clearSelection();
    expect(service.hasCompletedSelection()).toBeFalse();
    expect(service.selectedIds()).toEqual([]);
    expect(localStorage.getItem('fdp_selected_games_guest')).toBeNull();
  });
});
