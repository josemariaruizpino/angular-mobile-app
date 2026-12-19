import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { TranslationKey } from '../../../core/data/translations';
import { AuthService } from '../../../core/services/auth.service';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-settings-account',
  standalone: true,
  imports: [IconComponent, TranslatePipe],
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

  // Formulario del perfil: los cambios solo se guardan al pulsar Guardar
  readonly name = signal('');
  readonly photo = signal<string | null>(null);
  readonly password = signal('');
  readonly passwordOpen = signal(false);
  readonly passwordTooShort = computed(() => this.password().length > 0 && this.password().length < 6);
  readonly isDirty = computed(() => {
    const user = this.authService.user();
    if (!user) return false;
    return (
      this.name().trim() !== (user.displayName ?? '') ||
      this.photo() !== user.photoURL ||
      this.password().length > 0
    );
  });

  constructor() {
    effect(() => this.resetForm());
  }

  resetForm(): void {
    const user = this.authService.user();
    this.name.set(user?.displayName ?? '');
    this.photo.set(user?.photoURL ?? null);
    this.password.set('');
    this.passwordOpen.set(false);
  }

  /** La foto se reduce a 160 px antes de guardarla, para que pese poco. */
  onPhotoPick(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const img = new Image();
    img.onload = () => {
      const size = 160;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const side = Math.min(img.width, img.height);
      canvas
        .getContext('2d')
        ?.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
      this.photo.set(canvas.toDataURL('image/jpeg', 0.8));
      URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(file);
  }

  async onSaveProfile(): Promise<void> {
    if (!this.isDirty() || this.passwordTooShort()) return;
    const ok = await this.authService.updateProfileData({
      displayName: this.name().trim(),
      photoURL: this.photo(),
      password: this.password() || undefined
    });
    if (ok) {
      this.password.set('');
      this.statusMessageKey.set('profile.saved');
    }
  }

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
