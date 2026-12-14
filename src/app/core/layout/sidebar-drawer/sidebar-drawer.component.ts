import { ChangeDetectionStrategy, Component, HostListener, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NavigationService } from '../../services/navigation.service';
import { ThemeService } from '../../services/theme.service';
import { LanguageService } from '../../services/language.service';
import { AuthService } from '../../services/auth.service';
import { SelectedGamesService } from '../../services/selected-games.service';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import { BrandMarkComponent } from '../../../shared/components/brand-mark/brand-mark.component';

@Component({
  selector: 'app-sidebar-drawer',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, IconComponent, BrandMarkComponent, TranslatePipe],
  templateUrl: './sidebar-drawer.component.html',
  styleUrl: './sidebar-drawer.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SidebarDrawerComponent {
  readonly navService = inject(NavigationService);
  readonly themeService = inject(ThemeService);
  readonly languageService = inject(LanguageService);
  readonly authService = inject(AuthService);
  readonly selectedGamesService = inject(SelectedGamesService);
  readonly games = this.selectedGamesService.selectedGames;

  @HostListener('window:keydown.escape')
  onEscape(): void {
    if (this.navService.isDrawerOpen()) {
      this.navService.closeDrawer();
    }
  }

  onClose(): void {
    this.navService.closeDrawer();
  }

  onBackdropClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('drawer-backdrop')) {
      this.navService.closeDrawer();
    }
  }
}
