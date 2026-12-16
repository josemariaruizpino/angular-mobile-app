import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { NavigationService } from '../services/navigation.service';
import { PreferencesService } from '../services/preferences.service';
import { SelectedGamesService } from '../services/selected-games.service';
import { ToastService } from '../services/toast.service';

/**
 * Guard de la ruta raíz (''):
 * 1. Si no ha iniciado sesión ni elegido invitado -> /welcome
 * 2. Si ya entró pero aún no ha seleccionado sus juegos -> /games
 * 3. Si ya seleccionó sus juegos -> /my-games (o el juego único si eligió solo 1)
 */
export const entryRedirectGuard: CanActivateFn = async () => {
  const authService = inject(AuthService);
  const selectedGamesService = inject(SelectedGamesService);
  const router = inject(Router);

  await authService.waitForInit();

  if (!authService.hasEnteredApp()) {
    return router.createUrlTree(['/welcome']);
  }

  if (!selectedGamesService.hasCompletedSelection()) {
    return router.createUrlTree(['/games']);
  }

  return router.createUrlTree([selectedGamesService.defaultRoute()]);
};

/**
 * Guard para /games:
 * Exige haber iniciado sesión o elegido modo invitado.
 */
export const requireEntryGuard: CanActivateFn = async () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  await authService.waitForInit();

  if (!authService.hasEnteredApp()) {
    return router.createUrlTree(['/welcome']);
  }

  return true;
};

/**
 * Guard para todas las rutas internas de la app:
 * 1. Exige haber iniciado sesión o elegido modo invitado (-> /welcome).
 * 2. Exige haber seleccionado al menos un TCG en /games; si intenta escapar sin elegir,
 *    bloquea la navegación, cierra el drawer y muestra un toast de aviso.
 */
export const requireSelectedGamesGuard: CanActivateFn = async () => {
  const authService = inject(AuthService);
  const selectedGamesService = inject(SelectedGamesService);
  const toastService = inject(ToastService);
  const navService = inject(NavigationService);
  const router = inject(Router);

  await authService.waitForInit();

  if (!authService.hasEnteredApp()) {
    return router.createUrlTree(['/welcome']);
  }

  if (!selectedGamesService.hasCompletedSelection()) {
    navService.closeDrawer();
    toastService.show('games.mustSelectToast', 'warning');
    if (router.url.startsWith('/games')) {
      return false;
    }
    return router.createUrlTree(['/games']);
  }

  return true;
};

/**
 * Guard de /welcome: quien llega por primera vez ve antes la presentación.
 * Todas las rutas protegidas acaban en /welcome, así que basta con este punto.
 */
export const onboardingGuard: CanActivateFn = async () => {
  const authService = inject(AuthService);
  const preferences = inject(PreferencesService);
  const router = inject(Router);

  await authService.waitForInit();

  if (!authService.hasEnteredApp() && !preferences.onboardingSeen()) {
    return router.createUrlTree(['/onboarding']);
  }

  return true;
};
