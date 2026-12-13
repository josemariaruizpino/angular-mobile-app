import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { LanguageService } from '../../core/services/language.service';
import { AppLanguage, TranslationKey } from '../../core/data/translations';
import { ThemeMode, ThemeService } from '../../core/services/theme.service';
import { CardComponent } from '../../shared/components/card/card.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [RouterLink, CardComponent, IconComponent, TranslatePipe],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SettingsComponent {
  readonly themeService = inject(ThemeService);
  readonly authService = inject(AuthService);
  readonly languageService = inject(LanguageService);
  private readonly router = inject(Router);

  readonly notificationsEnabled = signal<boolean>(true);
  readonly animationsEnabled = signal<boolean>(true);
  readonly hapticFeedback = signal<boolean>(true);
  readonly confirmDeleteOpen = signal<boolean>(false);
  readonly statusMessageKey = signal<TranslationKey | null>(null);

  setTheme(mode: ThemeMode): void {
    this.themeService.setTheme(mode);
  }

  setLanguage(lang: AppLanguage): void {
    this.languageService.setLanguage(lang);
  }

  toggleNotifications(): void {
    this.notificationsEnabled.update((v) => !v);
  }

  toggleAnimations(): void {
    this.animationsEnabled.update((v) => !v);
  }

  toggleHaptic(): void {
    this.hapticFeedback.update((v) => !v);
  }

  async onSignInWithGoogle(): Promise<void> {
    this.statusMessageKey.set(null);
    await this.authService.signInWithGoogle();
  }

  async onSignOut(): Promise<void> {
    this.confirmDeleteOpen.set(false);
    this.statusMessageKey.set(null);
    await this.authService.signOut();
    await this.router.navigate(['/welcome']);
  }

  onRequestDeleteAccount(): void {
    this.confirmDeleteOpen.set(true);
    this.statusMessageKey.set(null);
  }

  onCancelDeleteAccount(): void {
    this.confirmDeleteOpen.set(false);
  }

  async onConfirmDeleteAccount(): Promise<void> {
    const deleted = await this.authService.deleteAccount();
    if (deleted) {
      this.confirmDeleteOpen.set(false);
      await this.router.navigate(['/welcome']);
    }
  }

  onClearLocalData(): void {
    this.authService.clearLocalData();
    this.statusMessageKey.set('settings.localDataCleared');
  }
}
