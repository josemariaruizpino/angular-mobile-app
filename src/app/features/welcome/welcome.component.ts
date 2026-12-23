import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AppLanguage } from '../../core/data/translations';
import { AuthService } from '../../core/services/auth.service';
import { LanguageService } from '../../core/services/language.service';
import { SelectedGamesService } from '../../core/services/selected-games.service';
import { ThemeService } from '../../core/services/theme.service';
import { BrandMarkComponent } from '../../shared/components/brand-mark/brand-mark.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

type EmailAuthMode = 'login' | 'register';

function passwordMatchValidator(group: AbstractControl): ValidationErrors | null {
  const password = group.get('password')?.value as string | undefined;
  const confirm = group.get('confirmPassword')?.value as string | undefined;
  if (!confirm) {
    return null;
  }
  return password === confirm ? null : { passwordsMismatch: true };
}

@Component({
  selector: 'app-welcome',
  standalone: true,
  imports: [RouterLink, ReactiveFormsModule, IconComponent, BrandMarkComponent, TranslatePipe],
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
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);

  readonly emailPanelOpen = signal<boolean>(
    this.route.snapshot.queryParamMap.get('auth') === 'email'
  );
  readonly emailMode = signal<EmailAuthMode>('login');
  private readonly initialMode: EmailAuthMode =
    this.route.snapshot.queryParamMap.get('mode') === 'register' ? 'register' : 'login';
  readonly showPassword = signal<boolean>(false);
  readonly resetSent = signal<boolean>(false);
  readonly submitted = signal<boolean>(false);

  readonly emailForm = this.fb.nonNullable.group(
    {
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required]],
      confirmPassword: ['']
    },
    { validators: passwordMatchValidator }
  );

  constructor() {
    if (this.emailPanelOpen() && this.initialMode === 'register') {
      this.setEmailMode('register');
    }
  }

  onSetLanguage(lang: AppLanguage): void {
    this.languageService.setLanguage(lang);
  }

  private nextEntryRoute(): string {
    const isDesktop =
      typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches;
    if (isDesktop) {
      return '/home';
    }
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

  openEmailPanel(mode: EmailAuthMode = 'login'): void {
    this.authService.clearError();
    this.resetSent.set(false);
    this.submitted.set(false);
    this.emailPanelOpen.set(true);
    this.setEmailMode(mode);
  }

  closeEmailPanel(): void {
    this.authService.clearError();
    this.resetSent.set(false);
    this.submitted.set(false);
    this.showPassword.set(false);
    this.emailForm.patchValue({ password: '', confirmPassword: '' });
    this.emailPanelOpen.set(false);
  }

  setEmailMode(mode: EmailAuthMode): void {
    this.emailMode.set(mode);
    this.authService.clearError();
    this.resetSent.set(false);
    this.submitted.set(false);

    const passwordCtrl = this.emailForm.controls.password;
    const confirmCtrl = this.emailForm.controls.confirmPassword;

    if (mode === 'register') {
      passwordCtrl.setValidators([Validators.required, Validators.minLength(8)]);
      confirmCtrl.setValidators([Validators.required]);
    } else {
      passwordCtrl.setValidators([Validators.required]);
      confirmCtrl.clearValidators();
      confirmCtrl.setValue('');
    }

    passwordCtrl.updateValueAndValidity();
    confirmCtrl.updateValueAndValidity();
    this.emailForm.updateValueAndValidity();
  }

  togglePasswordVisibility(): void {
    this.showPassword.update((v) => !v);
  }

  async onEmailSubmit(): Promise<void> {
    this.submitted.set(true);
    this.resetSent.set(false);
    this.emailForm.markAllAsTouched();

    if (this.emailForm.invalid) {
      return;
    }

    const { email, password } = this.emailForm.getRawValue();
    const ok =
      this.emailMode() === 'register'
        ? await this.authService.registerWithEmail(email, password)
        : await this.authService.signInWithEmail(email, password);

    if (ok) {
      this.emailForm.reset();
      this.submitted.set(false);
      await this.router.navigate([this.nextEntryRoute()], { replaceUrl: true });
    }
  }

  async onForgotPassword(): Promise<void> {
    this.resetSent.set(false);
    const emailCtrl = this.emailForm.controls.email;
    emailCtrl.markAsTouched();

    if (emailCtrl.invalid) {
      return;
    }

    const ok = await this.authService.sendPasswordReset(emailCtrl.value);
    if (ok) {
      this.resetSent.set(true);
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
