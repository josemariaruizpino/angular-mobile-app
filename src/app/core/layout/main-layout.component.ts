import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { HeaderComponent } from './header/header.component';
import { SidebarDrawerComponent } from './sidebar-drawer/sidebar-drawer.component';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [RouterOutlet, HeaderComponent, SidebarDrawerComponent],
  template: `
    <div class="app-viewport" [class.app-viewport--bare]="hideChrome()">
      @if (!hideChrome()) {
        <!-- Cabecera Sticky -->
        <app-header />

        <!-- Menú Lateral Hamburguesa -->
        <app-sidebar-drawer />
      }

      <!-- Contenedor Principal de Vistas -->
      <main class="main-content">
        <router-outlet />
      </main>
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

    .main-content {
      flex: 1;
      width: 100%;
      display: flex;
      flex-direction: column;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MainLayoutComponent {
  private readonly router = inject(Router);
  readonly hideChrome = signal<boolean>(this.readHideChrome());

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed()
      )
      .subscribe(() => {
        this.hideChrome.set(this.readHideChrome());
      });
  }

  private readHideChrome(): boolean {
    let current = this.router.routerState.snapshot.root;
    while (current.firstChild) {
      current = current.firstChild;
    }
    return Boolean(current.data?.['hideChrome']);
  }
}
