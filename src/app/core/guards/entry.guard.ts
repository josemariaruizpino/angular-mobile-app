import { inject } from '@angular/core';
import { CanActivateFn, GuardResult, Router } from '@angular/router';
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

  // En la web, quien aún no ha entrado ve la home (que le invita a crear su perfil)
  if (!authService.hasEnteredApp()) {
    return router.createUrlTree([isDesktopViewport() ? '/home' : '/welcome']);
  }

  if (!selectedGamesService.hasCompletedSelection()) {
    return router.createUrlTree(['/games']);
  }

  // En la web (escritorio) se entra a la página de inicio; en móvil, directo al primer juego.
  const isDesktop = typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches;
  return router.createUrlTree([isDesktop ? '/home' : selectedGamesService.defaultRoute()]);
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

  // La presentación solo existe en móvil; en escritorio se va directo a la bienvenida.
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
 * Guard de /home: en la web es pública (portada para visitantes);
 * en móvil se comporta como el resto de rutas internas.
 */
export const homeGuard: CanActivateFn = async (route, state) => {
  const authService = inject(AuthService);
  const selectedGamesService = inject(SelectedGamesService);
  const router = inject(Router);

  await authService.waitForInit();

  if (isDesktopViewport()) {
    if (authService.hasEnteredApp() && !selectedGamesService.hasCompletedSelection()) {
      return router.createUrlTree(['/games']);
    }
    return true;
  }
  return (await requireSelectedGamesGuard(route, state)) as GuardResult;
};
