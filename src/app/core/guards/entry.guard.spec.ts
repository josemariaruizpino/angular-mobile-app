import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, provideRouter } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { PreferencesService } from '../services/preferences.service';
import { onboardingGuard } from './entry.guard';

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

  it('enseña la presentación en la primera visita', async () => {
    const result = await run(false, false);
    expect(result).toEqual(TestBed.inject(Router).createUrlTree(['/onboarding']));
  });

  it('no la repite si ya se vio', async () => {
    expect(await run(false, true)).toBeTrue();
  });

  it('no la enseña a quien ya usa la app', async () => {
    expect(await run(true, false)).toBeTrue();
  });
});
