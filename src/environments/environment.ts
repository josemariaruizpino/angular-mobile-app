import type { AppEnvironment } from './environment.model';
import {
  GENERATED_APP_CHECK_SITE_KEY,
  GENERATED_CONTACT_EMAIL,
  GENERATED_FIREBASE_CONFIG
} from './environment.generated';

/**
 * Configuración de desarrollo.
 * Ninguna credencial se guarda en este archivo: se inyectan en tiempo de build
 * desde `.env` (local, ignorado por Git) o variables de entorno de CI/CD.
 */
export const environment: AppEnvironment = {
  production: false,
  appName: 'Fase de Pensar',
  contactEmail: GENERATED_CONTACT_EMAIL,
  appCheckSiteKey: GENERATED_APP_CHECK_SITE_KEY,
  firebase: GENERATED_FIREBASE_CONFIG
};
