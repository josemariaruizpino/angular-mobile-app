import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslationKey } from '../../../core/data/translations';
import { AuthService } from '../../../core/services/auth.service';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-settings-account',
  standalone: true,
  imports: [RouterLink, IconComponent, TranslatePipe],
  templateUrl: './settings-account.component.html',
  styleUrl: './settings-account.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SettingsAccountComponent {
  readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly confirmDeleteOpen = signal<boolean>(false);
  readonly statusMessageKey = signal<TranslationKey | null>(null);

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
