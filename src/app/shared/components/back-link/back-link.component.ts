import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../icon/icon.component';
import { TranslatePipe } from '../../pipes/translate.pipe';

/** Botón "Atrás" que lleva al paso anterior del flujo. */
@Component({
  selector: 'app-back-link',
  standalone: true,
  imports: [RouterLink, IconComponent, TranslatePipe],
  template: `
    <a [routerLink]="link()" class="back-link touch-target" [attr.aria-label]="'common.backTo' | t:{ target: target() }">
      <app-icon name="arrow-left" [size]="20" />
      <span>{{ 'common.back' | t }}</span>
    </a>
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      position: sticky;
      top: var(--chrome-height);
      z-index: 20;
      height: var(--nav-height);
      margin-top: -8px;
      margin-bottom: 0.5rem;
      background: var(--bg-app);
    }

    .back-link {
      display: inline-flex;
      align-items: center;
      gap: 0.375rem;
      margin-left: -0.5rem;
      padding: 0 0.5rem;
      color: var(--text-primary);
      font-family: var(--font-display);
      font-size: 1.125rem;
      font-weight: 700;

      &:hover {
        color: var(--accent);
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class BackLinkComponent {
  /** Ruta del paso anterior. */
  readonly link = input.required<string>();
  /** Nombre del paso anterior, para el texto accesible. */
  readonly target = input.required<string>();
}
