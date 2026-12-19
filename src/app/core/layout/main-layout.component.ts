import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { HeaderComponent } from './header/header.component';
import { GamesSidebarComponent } from './games-sidebar/games-sidebar.component';
import { SidebarDrawerComponent } from './sidebar-drawer/sidebar-drawer.component';
import { GameTabsComponent } from './game-tabs/game-tabs.component';
import { ToastComponent } from '../../shared/components/toast/toast.component';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [RouterOutlet, HeaderComponent, SidebarDrawerComponent, GamesSidebarComponent, GameTabsComponent, ToastComponent],
  template: `
    <div class="app-viewport" [class.app-viewport--bare]="hideChrome()">
      @if (!hideChrome()) {
        <!-- Cabecera Sticky -->
        <app-header />

        <!-- Menú Lateral Hamburguesa -->
        <app-sidebar-drawer />
      }

      <div class="app-body">
        @if (!hideChrome() && !hideGames()) {
          <app-games-sidebar />
        }

        <!-- Contenedor Principal de Vistas -->
        <main class="main-content">
          <!-- Móvil, 2+ juegos: pestañas para cambiar de juego -->
          @if (!hideChrome()) {
            <app-game-tabs />
          }
          <router-outlet />
        </main>
      </div>

      <!-- Notificaciones Toast globales -->
      <app-toast />
    </div>
  `,
  styles: `
    .app-viewport {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      position: relative;
    }

    /* Sin cabecera, las barras fijas suben hasta el borde */
    .app-viewport--bare {
      --chrome-height: env(safe-area-inset-top, 0px);
    }

    .app-body {
      flex: 1;
      display: flex;
    }

    .main-content {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MainLayoutComponent {
  private readonly router = inject(Router);
  readonly hideChrome = signal<boolean>(this.readRouteFlag('hideChrome'));
  /** Hasta que termina la primera navegación no se sabe la ruta: mejor no mostrarlos que verlos desaparecer. */
  readonly hideGames = signal<boolean>(!this.router.navigated || this.readRouteFlag('hideGames'));

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed()
      )
      .subscribe(() => {
        this.hideChrome.set(this.readRouteFlag('hideChrome'));
        this.hideGames.set(this.readRouteFlag('hideGames'));
      });
  }

  /** Basta con que la marque la ruta activa o cualquiera de sus padres. */
  private readRouteFlag(flag: 'hideChrome' | 'hideGames'): boolean {
    let current = this.router.routerState.snapshot.root;
    while (current) {
      if (current.data?.[flag]) {
        return true;
      }
      current = current.firstChild!;
    }
    return false;
  }
}
