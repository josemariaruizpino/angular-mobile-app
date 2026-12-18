import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ToastService } from '../../../core/services/toast.service';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-toast',
  standalone: true,
  imports: [IconComponent, TranslatePipe],
  template: `
    @if (toastService.current(); as toast) {
      <div
        class="toast-container"
        [class]="'toast-container toast--' + toast.tone"
        role="alert"
        aria-live="assertive"
      >
        <span class="toast-icon">
          <app-icon [name]="toast.tone === 'info' ? 'info' : 'alert'" [size]="20" />
        </span>
        <span class="toast-text">{{ toast.messageKey | t:toast.params }}</span>
        <button
          type="button"
          class="toast-close"
          (click)="toastService.dismiss()"
          [attr.aria-label]="'drawer.close' | t"
        >
          <app-icon name="close" [size]="16" />
        </button>
      </div>
    }
  `,
  styles: `
    .toast-container {
      position: fixed;
      left: 50%;
      /* abajo, como es habitual; las páginas con barra inferior suben el margen */
      bottom: calc(var(--toast-offset, 1.25rem) + var(--safe-bottom));
      transform: translateX(-50%);
      z-index: 120;
      width: min(calc(100vw - 2rem), 460px);
      display: flex;
      align-items: center;
      gap: 0.625rem;
      padding: 0.75rem 0.9rem;
      border-radius: var(--radius-md);
      border: 2px solid var(--border-strong);
      background: var(--surface-card);
      color: var(--text-primary);
      box-shadow: var(--shadow-lg);
      animation: toast-in 0.2s var(--ease-out);
    }

    /* rojo con texto blanco (6,5:1); el borde lo separa también del fondo oscuro */
    .toast--warning,
    .toast--error {
      border-color: #ffb4ab;
      background: #b3261e;
      color: #ffffff;

      .toast-icon {
        background: #ffffff;
        color: #b3261e;
      }
    }

    .toast-icon {
      display: grid;
      place-items: center;
      width: 2.25rem;
      height: 2.25rem;
      border-radius: var(--radius-sm);
      background: var(--accent-soft);
      color: var(--accent);
      flex-shrink: 0;
    }

    .toast-text {
      flex: 1;
      font-size: 0.9rem;
      font-weight: 600;
      line-height: 1.35;
    }

    .toast-close {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 36px;
      height: 36px;
      border: none;
      border-radius: var(--radius-sm);
      background: transparent;
      color: inherit;
      cursor: pointer;
      flex-shrink: 0;

      &:hover {
        background: rgba(255, 255, 255, 0.18);
      }

      &:focus-visible {
        outline: 2px solid currentColor;
        outline-offset: 1px;
      }
    }

    @keyframes toast-in {
      from {
        opacity: 0;
        transform: translate(-50%, 10px);
      }
      to {
        opacity: 1;
        transform: translate(-50%, 0);
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ToastComponent {
  readonly toastService = inject(ToastService);
}
