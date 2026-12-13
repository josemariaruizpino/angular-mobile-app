import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslationKey } from '../../../core/data/translations';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-settings-security',
  standalone: true,
  imports: [IconComponent, TranslatePipe],
  templateUrl: './settings-security.component.html',
  styleUrl: './settings-security.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SettingsSecurityComponent {
  readonly standards: readonly TranslationKey[] = [
    'settings.stdAuth',
    'settings.stdSignals',
    'settings.stdStandalone',
    'settings.stdA11y'
  ];
}
