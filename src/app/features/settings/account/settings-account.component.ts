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
  readonly deletePassword = signal<string>('');
  readonly statusMessageKey = signal<TranslationKey | null>(null);

  async onSignInWithGoogle(): Promise<void> {
    this.statusMessageKey.set(null);
    await this.authService.signInWithGoogle();
  }

  async onSignInWithEmail(): Promise<void> {
    this.statusMessageKey.set(null);
    await this.router.navigate(['/welcome'], { queryParams: { auth: 'email' } });
  }

  async onSignOut(): Promise<void> {
    this.confirmDeleteOpen.set(false);
    this.deletePassword.set('');
    this.statusMessageKey.set(null);
    await this.authService.signOut();
    await this.router.navigate(['/welcome']);
  }

  onRequestDeleteAccount(): void {
    this.confirmDeleteOpen.set(true);
    this.deletePassword.set('');
    this.statusMessageKey.set(null);
  }

  onCancelDeleteAccount(): void {
    this.confirmDeleteOpen.set(false);
    this.deletePassword.set('');
  }

  onDeletePasswordInput(event: Event): void {
    const value = (event.target as HTMLInputElement | null)?.value ?? '';
    this.deletePassword.set(value);
  }

  async onConfirmDeleteAccount(): Promise<void> {
    const password = this.authService.isPasswordUser()
      ? this.deletePassword() || undefined
      : undefined;
    const deleted = await this.authService.deleteAccount(password);
    if (deleted) {
      this.confirmDeleteOpen.set(false);
      this.deletePassword.set('');
      await this.router.navigate(['/welcome']);
    }
  }

  onClearLocalData(): void {
    this.authService.clearLocalData();
    this.statusMessageKey.set('settings.localDataCleared');
  }
}
