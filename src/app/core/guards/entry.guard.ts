import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * Guard de entrada inicial:
 * - Si el usuario ya inició sesión con Google o eligió modo invitado, redirige a /games.
 * - En caso contrario, muestra la pantalla inicial de bienvenida y acceso (/welcome).
 */
export const entryRedirectGuard: CanActivateFn = async () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  await authService.waitForInit();

  if (authService.hasEnteredApp()) {
    return router.createUrlTree(['/games']);
  }

  return router.createUrlTree(['/welcome']);
};
