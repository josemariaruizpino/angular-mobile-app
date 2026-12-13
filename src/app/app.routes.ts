import { Routes } from '@angular/router';
import { entryRedirectGuard, requireEntryGuard } from './core/guards/entry.guard';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    canActivate: [entryRedirectGuard],
    loadComponent: () =>
      import('./features/welcome/welcome.component').then((m) => m.WelcomeComponent)
  },
  {
    path: 'welcome',
    title: 'Acceder • Fase de pensar',
    data: { hideChrome: true },
    loadComponent: () =>
      import('./features/welcome/welcome.component').then((m) => m.WelcomeComponent)
  },
  {
    path: 'privacy',
    title: 'Política de Privacidad • Fase de pensar',
    loadComponent: () =>
      import('./features/legal/privacy-policy.component').then((m) => m.PrivacyPolicyComponent)
  },
  {
    path: 'terms',
    title: 'Términos de Uso • Fase de pensar',
    loadComponent: () =>
      import('./features/legal/terms-of-service.component').then((m) => m.TermsOfServiceComponent)
  },
  {
    path: 'games',
    title: 'Elige tus juegos • TCG WORLD',
    canActivate: [requireEntryGuard],
    loadComponent: () =>
      import('./features/game-select/game-select.component').then((m) => m.GameSelectComponent)
  },
  {
    path: 'my-games',
    title: 'Mis Juegos • TCG WORLD',
    canActivate: [requireEntryGuard],
    loadComponent: () =>
      import('./features/my-games/my-games.component').then((m) => m.MyGamesComponent)
  },
  {
    path: 'favorites',
    title: 'Favoritos • TCG WORLD',
    canActivate: [requireEntryGuard],
    loadComponent: () =>
      import('./features/favorites/favorites.component').then((m) => m.FavoritesComponent)
  },
  {
    path: 'collection',
    title: 'Mi Colección • Riftbound',
    canActivate: [requireEntryGuard],
    loadComponent: () =>
      import('./features/collection/collection.component').then((m) => m.CollectionComponent)
  },
  {
    path: 'riftbound',
    title: 'Riftbound • Metagame y Guías',
    canActivate: [requireEntryGuard],
    loadComponent: () =>
      import('./features/riftbound/riftbound.component').then((m) => m.RiftboundComponent)
  },
  {
    path: 'riftbound/:slug',
    title: 'Guía de Leyenda • Riftbound',
    canActivate: [requireEntryGuard],
    loadComponent: () =>
      import('./features/riftbound/riftbound-detail.component').then((m) => m.RiftboundDetailComponent)
  },
  {
    path: 'cyberpunk',
    title: 'Cyberpunk • Metagame y Guías',
    canActivate: [requireEntryGuard],
    loadComponent: () =>
      import('./features/cyberpunk/cyberpunk.component').then((m) => m.CyberpunkComponent)
  },
  {
    path: 'cyberpunk/:slug',
    title: 'Guía de Arquetipo • Cyberpunk TCG',
    canActivate: [requireEntryGuard],
    loadComponent: () =>
      import('./features/cyberpunk/cyberpunk-detail.component').then((m) => m.CyberpunkDetailComponent)
  },
  {
    path: 'lorcana',
    title: 'Lorcana • Core Constructed',
    canActivate: [requireEntryGuard],
    loadComponent: () =>
      import('./features/lorcana/lorcana.component').then((m) => m.LorcanaComponent)
  },
  {
    path: 'lorcana/:slug',
    title: 'Guía de Mazo • Disney Lorcana',
    canActivate: [requireEntryGuard],
    loadComponent: () =>
      import('./features/lorcana/lorcana-detail.component').then((m) => m.LorcanaDetailComponent)
  },
  {
    path: 'pokemon',
    title: 'Pokémon • Metagame Standard',
    canActivate: [requireEntryGuard],
    loadComponent: () =>
      import('./features/pokemon/pokemon.component').then((m) => m.PokemonComponent)
  },
  {
    path: 'pokemon/:slug',
    title: 'Guía de Mazo • Pokémon TCG',
    canActivate: [requireEntryGuard],
    loadComponent: () =>
      import('./features/pokemon/pokemon-detail.component').then((m) => m.PokemonDetailComponent)
  },
  {
    path: 'magic',
    title: 'Magic • TCG WORLD',
    canActivate: [requireEntryGuard],
    loadComponent: () =>
      import('./features/home/home.component').then((m) => m.HomeComponent)
  },
  {
    path: 'sideboard',
    title: 'SIDEBOARD • Metagame Magic',
    canActivate: [requireEntryGuard],
    loadComponent: () =>
      import('./features/sideboard/sideboard-list.component').then((m) => m.SideboardListComponent)
  },
  {
    path: 'sideboard/:slug',
    title: 'Guía de Banquillo • SIDEBOARD',
    canActivate: [requireEntryGuard],
    loadComponent: () =>
      import('./features/sideboard/sideboard-detail.component').then((m) => m.SideboardDetailComponent)
  },
  {
    path: 'explore',
    title: 'Explorar • TCG WORLD',
    canActivate: [requireEntryGuard],
    loadComponent: () =>
      import('./features/explore/explore.component').then((m) => m.ExploreComponent)
  },
  {
    path: 'activity',
    title: 'Actividad • TCG WORLD',
    canActivate: [requireEntryGuard],
    loadComponent: () =>
      import('./features/activity/activity.component').then((m) => m.ActivityComponent)
  },
  {
    path: 'settings',
    title: 'Ajustes • TCG WORLD',
    canActivate: [requireEntryGuard],
    loadComponent: () =>
      import('./features/settings/settings.component').then((m) => m.SettingsComponent),
    loadChildren: () =>
      import('./features/settings/settings.routes').then((m) => m.SETTINGS_ROUTES)
  },
  {
    path: '**',
    redirectTo: ''
  }
];
