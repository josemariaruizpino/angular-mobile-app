import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = process.cwd();
const ENV_PATH = resolve(ROOT, '.env');
const OUT_PATH = resolve(ROOT, 'src/environments/environment.generated.ts');

/**
 * Parsea un archivo .env simple (KEY=VALUE) sin dependencias externas.
 */
function parseDotEnv(filePath) {
  if (!existsSync(filePath)) return {};
  const result = {};
  const lines = readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    result[key] = value;
  }
  return result;
}

const fileEnv = parseDotEnv(ENV_PATH);

// Las variables de entorno del sistema / CI (GitHub Secrets) tienen prioridad sobre .env local
function readVar(name, fallback = '') {
  const fromProcess = process.env[name];
  if (typeof fromProcess === 'string' && fromProcess.trim().length > 0) {
    return fromProcess.trim();
  }
  const fromFile = fileEnv[name];
  if (typeof fromFile === 'string' && fromFile.trim().length > 0) {
    return fromFile.trim();
  }
  return fallback;
}

const firebaseConfig = {
  apiKey: readVar('FIREBASE_API_KEY'),
  authDomain: readVar('FIREBASE_AUTH_DOMAIN'),
  projectId: readVar('FIREBASE_PROJECT_ID'),
  storageBucket: readVar('FIREBASE_STORAGE_BUCKET'),
  messagingSenderId: readVar('FIREBASE_MESSAGING_SENDER_ID'),
  appId: readVar('FIREBASE_APP_ID'),
  measurementId: readVar('FIREBASE_MEASUREMENT_ID')
};

const appCheckSiteKey = readVar('FIREBASE_APPCHECK_SITE_KEY');
const contactEmail = readVar('APP_CONTACT_EMAIL', 'privacidad@fasedepensar.app');

const requiredPairs = [
  ['FIREBASE_API_KEY', firebaseConfig.apiKey],
  ['FIREBASE_AUTH_DOMAIN', firebaseConfig.authDomain],
  ['FIREBASE_PROJECT_ID', firebaseConfig.projectId],
  ['FIREBASE_APP_ID', firebaseConfig.appId]
];
const missingRequired = requiredPairs.filter(([, val]) => !val).map(([key]) => key);
const isConfigured = missingRequired.length === 0;

const output = `// Archivo generado automáticamente por scripts/generate-env.mjs (IGNORADO POR GIT).
// No edites este archivo manualmente ni lo subas al repositorio.
import type { FirebaseWebConfig } from './environment.model';

export const GENERATED_FIREBASE_CONFIG: FirebaseWebConfig = ${JSON.stringify(firebaseConfig, null, 2)};

export const GENERATED_APP_CHECK_SITE_KEY = ${JSON.stringify(appCheckSiteKey)};

export const GENERATED_CONTACT_EMAIL = ${JSON.stringify(contactEmail)};
`;

writeFileSync(OUT_PATH, output, 'utf8');

// Nunca imprimimos valores de claves en logs de consola ni CI
console.log(
  `[env] environment.generated.ts listo (Firebase Auth: ${isConfigured ? 'configurado' : 'sin configurar'}, App Check: ${appCheckSiteKey ? 'activo' : 'opcional/inactivo'})`
);
if (missingRequired.length > 0) {
  console.warn(`[env] Faltan variables requeridas: ${missingRequired.join(', ')}`);
}
