import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NavigationService } from '../../services/navigation.service';
import { ThemeService } from '../../services/theme.service';
import { LanguageService } from '../../services/language.service';
import { AuthService } from '../../services/auth.service';
import { AppLanguage } from '../../data/translations';
import { GamesMenuComponent } from '../games-menu/games-menu.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, IconComponent, GamesMenuComponent, TranslatePipe],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class HeaderComponent {
  readonly navService = inject(NavigationService);
  readonly themeService = inject(ThemeService);
  readonly languageService = inject(LanguageService);
  readonly authService = inject(AuthService);

  onToggleDrawer(): void {
    this.navService.toggleDrawer();
  }

  onToggleTheme(): void {
    this.themeService.toggleTheme();
  }

  onSetLanguage(lang: AppLanguage): void {
    this.languageService.setLanguage(lang);
  }
}
