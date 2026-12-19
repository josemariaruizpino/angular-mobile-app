import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AppLanguage, TranslationKey } from '../../../core/data/translations';
import { LanguageService } from '../../../core/services/language.service';
import { ThemeMode, ThemeService } from '../../../core/services/theme.service';
import { RouterLink } from '@angular/router';
import { SettingsPreferencesComponent } from '../preferences/settings-preferences.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-settings-appearance',
  standalone: true,
  imports: [IconComponent, RouterLink, SettingsPreferencesComponent, TranslatePipe],
  templateUrl: './settings-appearance.component.html',
  styleUrl: './settings-appearance.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SettingsAppearanceComponent {
  readonly languages: readonly { id: AppLanguage; label: string }[] = [
    { id: 'es', label: 'Español' },
    { id: 'en', label: 'English' }
  ];

  readonly themes: readonly { id: ThemeMode; icon: string; labelKey: TranslationKey }[] = [
    { id: 'light', icon: 'sun', labelKey: 'settings.themeLight' },
    { id: 'dark', icon: 'moon', labelKey: 'settings.themeDark' },
    { id: 'system', icon: 'sliders', labelKey: 'settings.themeSystem' }
  ];

  readonly themeService = inject(ThemeService);
  readonly languageService = inject(LanguageService);

  setTheme(mode: ThemeMode): void {
    this.themeService.setTheme(mode);
  }

  setLanguage(lang: AppLanguage): void {
    this.languageService.setLanguage(lang);
  }
}
