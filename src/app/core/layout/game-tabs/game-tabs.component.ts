import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { SelectedGamesService } from '../../services/selected-games.service';

/**
 * Pestañas para cambiar de juego en móvil.
 * Solo aparecen si el usuario juega a 2 o más TCG y está dentro de uno de ellos.
 */
@Component({
  selector: 'app-game-tabs',
  standalone: true,
  imports: [RouterLink],
  template: `
    @if (visible()) {
      <nav class="game-tabs" aria-label="Juegos">
        @for (game of games(); track game.id) {
          <a
            class="game-tabs__tab"
            [class.is-active]="game.id === activeId()"
            [attr.aria-current]="game.id === activeId() ? 'page' : null"
            [routerLink]="game.path"
          >
            <img [src]="game.icon" alt="" width="20" height="20" />
            <span>{{ game.name }}</span>
          </a>
        }
      </nav>
    }
  `,
  styleUrl: './game-tabs.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class GameTabsComponent {
  private readonly router = inject(Router);
  private readonly selectedGamesService = inject(SelectedGamesService);

  protected readonly games = this.selectedGamesService.selectedGames;

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      startWith(null),
      map(() => this.router.url)
    ),
    { initialValue: this.router.url }
  );

  /** Juego activo: el primero cuya ruta coincide con el inicio de la URL (Magic incluye /sideboard). */
  protected readonly activeId = computed(() => {
    const url = this.url();
    const match = this.games().find(
      (game) => url.startsWith(game.path) || (game.id === 'magic' && url.startsWith('/sideboard'))
    );
    return match?.id ?? null;
  });

  /** Solo en la portada de cada juego (el catálogo), no dentro de un mazo. */
  private readonly onGameRoot = computed(() => {
    const path = this.url().split(/[?#]/)[0].replace(/\/$/, '');
    return this.games().some((game) => path === game.path);
  });

  protected readonly visible = computed(() => this.games().length > 1 && this.activeId() !== null && this.onGameRoot());
}
