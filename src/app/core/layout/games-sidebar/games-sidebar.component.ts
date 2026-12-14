import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NavigationService } from '../../services/navigation.service';
import { PreferencesService } from '../../services/preferences.service';
import { SelectedGamesService } from '../../services/selected-games.service';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';

/** Barra lateral de escritorio: los juegos elegidos en /games, Favoritos y Mi colección. */
@Component({
  selector: 'app-games-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, IconComponent, TranslatePipe],
  templateUrl: './games-sidebar.component.html',
  styleUrl: './games-sidebar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class GamesSidebarComponent {
  protected readonly games = inject(SelectedGamesService).selectedGames;
  protected readonly sections = inject(NavigationService).items;
  private readonly preferences = inject(PreferencesService);

  private readonly narrowQuery = matchMedia('(max-width: 1279px)');
  private readonly isNarrow = signal(this.narrowQuery.matches);

  /** Lo que haya elegido el usuario; si no ha elegido, plegada en pantallas estrechas. */
  protected readonly collapsed = computed(() => this.preferences.sidebarCollapsed() ?? this.isNarrow());

  constructor() {
    const onChange = (event: MediaQueryListEvent) => this.isNarrow.set(event.matches);
    this.narrowQuery.addEventListener('change', onChange);
    inject(DestroyRef).onDestroy(() => this.narrowQuery.removeEventListener('change', onChange));
  }

  protected toggle(): void {
    this.preferences.setSidebarCollapsed(!this.collapsed());
  }
}
