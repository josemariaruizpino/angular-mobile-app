import { Routes } from '@angular/router';

export const SETTINGS_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'account' },
  {
    path: 'account',
    loadComponent: () =>
      import('./account/settings-account.component').then((m) => m.SettingsAccountComponent)
  },
  {
    path: 'appearance',
    loadComponent: () =>
      import('./appearance/settings-appearance.component').then((m) => m.SettingsAppearanceComponent)
  },
  {
    path: 'preferences',
    loadComponent: () =>
      import('./preferences/settings-preferences.component').then((m) => m.SettingsPreferencesComponent)
  },
  {
    path: 'security',
    loadComponent: () =>
      import('./security/settings-security.component').then((m) => m.SettingsSecurityComponent)
  }
];
