import type { AppEnvironment } from './environment.model';
import {
  GENERATED_APP_CHECK_SITE_KEY,
  GENERATED_CONTACT_EMAIL,
  GENERATED_FIREBASE_CONFIG
} from './environment.generated';

/**
 * Configuración de producción.
 * Las credenciales se inyectan exclusivamente en tiempo de compilación mediante
 * GitHub Actions Secrets (o `.env` local ignorado por Git).
 */
export const environment: AppEnvironment = {
  production: true,
  appName: 'Fase de Pensar',
  contactEmail: GENERATED_CONTACT_EMAIL,
  appCheckSiteKey: GENERATED_APP_CHECK_SITE_KEY,
  firebase: GENERATED_FIREBASE_CONFIG
};
