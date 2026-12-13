import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { SelectedGamesService } from '../services/selected-games.service';

/**
 * Guard de la ruta raíz (''):
 * 1. Si no ha iniciado sesión ni elegido invitado -> /welcome
 * 2. Si ya entró pero aún no ha seleccionado sus juegos -> /games
 * 3. Si ya seleccionó sus juegos -> primer juego seleccionado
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
 * Guard para rutas internas de la app:
 * Si el usuario no ha iniciado sesión ni seleccionado modo invitado,
 * siempre se muestra primero /welcome.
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
