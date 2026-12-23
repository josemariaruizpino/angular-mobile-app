import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, provideRouter } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { PreferencesService } from '../services/preferences.service';
import { SelectedGamesService } from '../services/selected-games.service';
import {
  entryRedirectGuard,
  homeGuard,
  onboardingGuard,
  requireSelectedGamesGuard
} from './entry.guard';

describe('onboardingGuard', () => {
  const run = async (entered: boolean, seen: boolean) => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { waitForInit: async () => {}, hasEnteredApp: () => entered } },
        { provide: PreferencesService, useValue: { onboardingSeen: () => seen } }
      ]
    });
    return TestBed.runInInjectionContext(() =>
      onboardingGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot)
    );
  };

  const mockViewport = (mobile: boolean) => {
    spyOn(window, 'matchMedia').and.returnValue({ matches: mobile } as MediaQueryList);
  };

  it('enseña la presentación en la primera visita en móvil', async () => {
    mockViewport(true);
    const result = await run(false, false);
    expect(result).toEqual(TestBed.inject(Router).createUrlTree(['/onboarding']));
  });

  it('omite la presentación en escritorio', async () => {
    mockViewport(false);
    expect(await run(false, false)).toBeTrue();
  });

  it('no la repite si ya se vio', async () => {
    mockViewport(true);
    expect(await run(false, true)).toBeTrue();
  });

  it('no la enseña a quien ya usa la app', async () => {
    mockViewport(true);
    expect(await run(true, false)).toBeTrue();
  });
});

describe('desktop guards without forced /games redirect', () => {
  const setup = (entered: boolean, completedGames: boolean) => {
    spyOn(window, 'matchMedia').and.callFake((query: string) => ({
      matches: query.includes('min-width: 1024px')
    }) as MediaQueryList);

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { waitForInit: async () => {}, hasEnteredApp: () => entered } },
        {
          provide: SelectedGamesService,
          useValue: { hasCompletedSelection: () => completedGames, defaultRoute: () => '/magic' }
        }
      ]
    });
  };

  it('permite entrar a /home y rutas internas en escritorio sin login ni selección previa', async () => {
    setup(false, false);
    const entry = await TestBed.runInInjectionContext(() =>
      entryRedirectGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot)
    );
    const home = await TestBed.runInInjectionContext(() =>
      homeGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot)
    );
    const internal = await TestBed.runInInjectionContext(() =>
      requireSelectedGamesGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot)
    );

    expect(entry).toEqual(TestBed.inject(Router).createUrlTree(['/home']));
    expect(home).toBeTrue();
    expect(internal).toBeTrue();
  });

  it('no fuerza /games en /home en escritorio aunque el usuario haya entrado sin elegir juegos', async () => {
    setup(true, false);
    const home = await TestBed.runInInjectionContext(() =>
      homeGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot)
    );
    expect(home).toBeTrue();
  });
});
