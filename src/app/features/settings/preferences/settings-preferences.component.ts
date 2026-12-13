import { ChangeDetectionStrategy, Component, WritableSignal, inject } from '@angular/core';
import { TranslationKey } from '../../../core/data/translations';
import { PreferencesService } from '../../../core/services/preferences.service';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-settings-preferences',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './settings-preferences.component.html',
  styleUrl: './settings-preferences.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SettingsPreferencesComponent {
  private readonly preferencesService = inject(PreferencesService);

  readonly preferences: readonly {
    id: string;
    titleKey: TranslationKey;
    descKey: TranslationKey;
    enabled: WritableSignal<boolean>;
  }[] = [
    { id: 'push', titleKey: 'settings.pushTitle', descKey: 'settings.pushDesc', enabled: this.preferencesService.notificationsEnabled },
    { id: 'animations', titleKey: 'settings.animationsTitle', descKey: 'settings.animationsDesc', enabled: this.preferencesService.animationsEnabled },
    { id: 'haptic', titleKey: 'settings.hapticTitle', descKey: 'settings.hapticDesc', enabled: this.preferencesService.hapticFeedback }
  ];
}
