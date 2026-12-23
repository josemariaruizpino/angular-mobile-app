import { inject } from '@angular/core';
import { CanActivateFn, GuardResult, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { NavigationService } from '../services/navigation.service';
import { PreferencesService } from '../services/preferences.service';
import { SelectedGamesService } from '../services/selected-games.service';
import { ToastService } from '../services/toast.service';

/**
 * Guard de la ruta raíz (''):
 * - En escritorio: entra directo a /home sin forzar /welcome ni /games.
 * - En móvil:
 *   1. Si no ha iniciado sesión ni elegido invitado -> /welcome
 *   2. Si ya entró pero aún no ha seleccionado sus juegos -> /games
 *   3. Si ya seleccionó sus juegos -> su juego inicial
 */
export const entryRedirectGuard: CanActivateFn = async () => {
  const authService = inject(AuthService);
  const selectedGamesService = inject(SelectedGamesService);
  const router = inject(Router);

  await authService.waitForInit();

  if (isDesktopViewport()) {
    return router.createUrlTree(['/home']);
  }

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
 * En escritorio es accesible libremente; en móvil exige haber iniciado sesión o elegido modo invitado.
 */
export const requireEntryGuard: CanActivateFn = async () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  await authService.waitForInit();

  if (isDesktopViewport()) {
    return true;
  }

  if (!authService.hasEnteredApp()) {
    return router.createUrlTree(['/welcome']);
  }

  return true;
};

/**
 * Guard para las rutas internas de la app:
 * - En escritorio permite navegar libremente sin forzar login ni selección previa en /games.
 * - En móvil exige haber entrado (-> /welcome) y seleccionado al menos un TCG (-> /games).
 */
export const requireSelectedGamesGuard: CanActivateFn = async () => {
  const authService = inject(AuthService);
  const selectedGamesService = inject(SelectedGamesService);
  const toastService = inject(ToastService);
  const navService = inject(NavigationService);
  const router = inject(Router);

  await authService.waitForInit();

  if (isDesktopViewport()) {
    return true;
  }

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

  const isMobile = typeof window === 'undefined' || window.matchMedia('(max-width: 767px)').matches;

  if (isMobile && !authService.hasEnteredApp() && !preferences.onboardingSeen()) {
    return router.createUrlTree(['/onboarding']);
  }

  return true;
};

function isDesktopViewport(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches;
}

/**
 * Guard de /home: en escritorio actúa como portada pública sin forzar /games;
 * en móvil aplica el mismo flujo de acceso que el resto de rutas internas.
 */
export const homeGuard: CanActivateFn = async (route, state) => {
  if (isDesktopViewport()) {
    return true;
  }

  return (await requireSelectedGamesGuard(route, state)) as GuardResult;
};
