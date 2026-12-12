import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'games'
  },
  {
    path: 'games',
    title: 'Elige juego • Fase de pensar',
    loadComponent: () =>
      import('./features/game-select/game-select.component').then((m) => m.GameSelectComponent)
  },
  {
    path: 'riftbound',
    title: 'Riftbound • Metagame y Guías',
    loadComponent: () =>
      import('./features/riftbound/riftbound.component').then((m) => m.RiftboundComponent)
  },
  {
    path: 'riftbound/:slug',
    title: 'Guía de Leyenda • Riftbound',
    loadComponent: () =>
      import('./features/riftbound/riftbound-detail.component').then((m) => m.RiftboundDetailComponent)
  },
  {
    path: 'cyberpunk',
    title: 'Cyberpunk • Metagame y Guías',
    loadComponent: () =>
      import('./features/cyberpunk/cyberpunk.component').then((m) => m.CyberpunkComponent)
  },
  {
    path: 'cyberpunk/:slug',
    title: 'Guía de Arquetipo • Cyberpunk TCG',
    loadComponent: () =>
      import('./features/cyberpunk/cyberpunk-detail.component').then((m) => m.CyberpunkDetailComponent)
  },
  {
    path: 'lorcana',
    title: 'Lorcana • Core Constructed',
    loadComponent: () =>
      import('./features/lorcana/lorcana.component').then((m) => m.LorcanaComponent)
  },
  {
    path: 'lorcana/:slug',
    title: 'Guía de Mazo • Disney Lorcana',
    loadComponent: () =>
      import('./features/lorcana/lorcana-detail.component').then((m) => m.LorcanaDetailComponent)
  },
  {
    path: 'pokemon',
    title: 'Pokémon • Metagame Standard',
    loadComponent: () =>
      import('./features/pokemon/pokemon.component').then((m) => m.PokemonComponent)
  },
  {
    path: 'pokemon/:slug',
    title: 'Guía de Mazo • Pokémon TCG',
    loadComponent: () =>
      import('./features/pokemon/pokemon-detail.component').then((m) => m.PokemonDetailComponent)
  },
  {
    path: 'magic',
    title: 'Inicio • MinimalApp',
    loadComponent: () =>
      import('./features/home/home.component').then((m) => m.HomeComponent)
  },
  {
    path: 'sideboard',
    title: 'SIDEBOARD • Metagame Pauper',
    loadComponent: () =>
      import('./features/sideboard/sideboard-list.component').then((m) => m.SideboardListComponent)
  },
  {
    path: 'sideboard/:slug',
    title: 'Guía de Banquillo • SIDEBOARD',
    loadComponent: () =>
      import('./features/sideboard/sideboard-detail.component').then((m) => m.SideboardDetailComponent)
  },
  {
    path: 'players',
    title: 'Jugadores • Pauper',
    loadComponent: () =>
      import('./features/players/players-list.component').then((m) => m.PlayersListComponent)
  },
  {
    path: 'players/:slug',
    title: 'Perfil de Jugador • Pauper',
    loadComponent: () =>
      import('./features/players/player-detail.component').then((m) => m.PlayerDetailComponent)
  },
  {
    path: 'explore',
    title: 'Explorar • MinimalApp',
    loadComponent: () =>
      import('./features/explore/explore.component').then((m) => m.ExploreComponent)
  },
  {
    path: 'activity',
    title: 'Actividad • MinimalApp',
    loadComponent: () =>
      import('./features/activity/activity.component').then((m) => m.ActivityComponent)
  },
  {
    path: 'settings',
    title: 'Ajustes • MinimalApp',
    loadComponent: () =>
      import('./features/settings/settings.component').then((m) => m.SettingsComponent)
  },
  {
    path: '**',
    redirectTo: 'games'
  }
];
