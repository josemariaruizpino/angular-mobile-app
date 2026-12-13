import { TranslationKey } from '../../core/data/translations';

/** Secciones de ajustes: cada una es una ruta hija de /settings.
 *  Para añadir otra: una entrada aquí y su ruta en settings.routes.ts. */
export const SETTINGS_SECTIONS: readonly { path: string; icon: string; labelKey: TranslationKey }[] = [
  { path: 'account', icon: 'user', labelKey: 'settings.navAccount' },
  { path: 'appearance', icon: 'sun', labelKey: 'settings.appearance' },
  { path: 'preferences', icon: 'sliders', labelKey: 'settings.navPreferences' },
  { path: 'security', icon: 'shield', labelKey: 'settings.navSecurity' }
];
