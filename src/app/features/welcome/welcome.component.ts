import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { LanguageService } from '../../core/services/language.service';
import { SelectedGamesService } from '../../core/services/selected-games.service';
import { ThemeService } from '../../core/services/theme.service';
import { AppLanguage } from '../../core/data/translations';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';
import { BrandMarkComponent } from '../../shared/components/brand-mark/brand-mark.component';

@Component({
  selector: 'app-welcome',
  standalone: true,
  imports: [RouterLink, IconComponent, BrandMarkComponent, TranslatePipe],
  templateUrl: './welcome.component.html',
  styleUrl: './welcome.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class WelcomeComponent {
  readonly authService = inject(AuthService);
  readonly languageService = inject(LanguageService);
  readonly themeService = inject(ThemeService);
  private readonly selectedGamesService = inject(SelectedGamesService);
  private readonly router = inject(Router);

  readonly benefits = [
    { icon: 'sparkles', key: 'welcome.benefitFavorites' },
    { icon: 'grid', key: 'welcome.benefitDefaultGame' },
    { icon: 'shield', key: 'welcome.benefitPrivacy' }
  ] as const;

  onSetLanguage(lang: AppLanguage): void {
    this.languageService.setLanguage(lang);
  }

  private nextEntryRoute(): string {
    return this.selectedGamesService.hasCompletedSelection()
      ? this.selectedGamesService.defaultRoute()
      : '/games';
  }

  async onGoogleSignIn(): Promise<void> {
    const ok = await this.authService.signInWithGoogle();
    if (ok) {
      await this.router.navigate([this.nextEntryRoute()], { replaceUrl: true });
    }
  }

  async onContinueAsGuest(): Promise<void> {
    this.authService.continueAsGuest();
    await this.router.navigate([this.nextEntryRoute()], { replaceUrl: true });
  }

  async onEnterApp(): Promise<void> {
    await this.router.navigate([this.nextEntryRoute()], { replaceUrl: true });
  }

  async onSignOut(): Promise<void> {
    await this.authService.signOut();
  }
}
