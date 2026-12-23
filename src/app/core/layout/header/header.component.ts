import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { NavigationService } from '../../services/navigation.service';
import { SelectedGamesService } from '../../services/selected-games.service';
import { ThemeService } from '../../services/theme.service';
import { BrandMarkComponent } from '../../../shared/components/brand-mark/brand-mark.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, IconComponent, BrandMarkComponent, TranslatePipe],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class HeaderComponent {
  readonly navService = inject(NavigationService);
  readonly authService = inject(AuthService);
  readonly selectedGamesService = inject(SelectedGamesService);
  readonly themeService = inject(ThemeService);

  private readonly router = inject(Router);
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      startWith(null),
      map(() => this.router.url)
    ),
    { initialValue: this.router.url }
  );

  /** Juego actual según la URL o el primero elegido por el usuario. */
  readonly currentGame = computed(() => {
    const games = this.selectedGamesService.selectedGames();
    const url = this.url();
    return (
      games.find((g) => url.startsWith(g.path) || (g.id === 'magic' && url.startsWith('/sideboard'))) ??
      games[0] ??
      null
    );
  });

  readonly gameMenuOpen = signal<boolean>(false);

  constructor() {
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed()
      )
      .subscribe(() => this.gameMenuOpen.set(false));
  }

  onToggleDrawer(): void {
    this.navService.toggleDrawer();
  }

  onToggleGameMenu(): void {
    this.gameMenuOpen.update((open) => !open);
  }

  onCloseGameMenu(): void {
    this.gameMenuOpen.set(false);
  }
}
