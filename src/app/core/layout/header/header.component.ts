import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NavigationService } from '../../services/navigation.service';
import { AuthService } from '../../services/auth.service';
import { SelectedGamesService } from '../../services/selected-games.service';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import { BrandMarkComponent } from '../../../shared/components/brand-mark/brand-mark.component';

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

  /** Juegos elegidos por el usuario en /games, mostrados directamente en el header. */
  readonly selectedGames = this.selectedGamesService.selectedGames;

  /** Secciones del menú central; Mi Colección y Favoritos van aparte, junto a la cuenta. */
  readonly mainItems = computed(() =>
    this.navService.items().filter((item) => item.id !== 'favorites' && item.id !== 'collection')
  );
  readonly collectionItem = computed(() => this.navService.items().find((item) => item.id === 'collection'));
  readonly favoritesItem = computed(() => this.navService.items().find((item) => item.id === 'favorites'));

  onToggleDrawer(): void {
    this.navService.toggleDrawer();
  }
}
