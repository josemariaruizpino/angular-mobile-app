import { ChangeDetectionStrategy, Component, HostListener, computed, inject } from '@angular/core';
import { LorcanaCardImagesService } from '../../core/services/lorcana-card-images.service';
import { IconComponent } from '../../shared/components/icon/icon.component';

@Component({
  selector: 'app-lorcana-card-preview',
  standalone: true,
  imports: [IconComponent],
  template: `
    @if (preview(); as active) {
      @if (active.pinned) {
        <div
          class="card-preview__backdrop"
          role="dialog"
          aria-modal="true"
          [attr.aria-label]="'Vista previa de ' + active.name"
          (click)="close()"
        >
          <div class="card-preview__modal" (click)="$event.stopPropagation()">
            <div class="card-preview__header">
              <span class="card-preview__title">{{ active.name }}</span>
              <button
                type="button"
                class="card-preview__close touch-target"
                aria-label="Cerrar vista previa"
                (click)="close()"
              >
                <app-icon name="close" [size]="20" />
              </button>
            </div>
            <img
              [src]="active.image.url"
              [alt]="active.name"
              class="card-preview__image"
              [class.is-landscape]="active.image.orientation === 'landscape'"
            />
          </div>
        </div>
      } @else {
        <div
          class="card-preview__float"
          [class.is-landscape]="active.image.orientation === 'landscape'"
          [style.left.px]="position().left"
          [style.top.px]="position().top"
          aria-hidden="true"
        >
          <img
            [src]="active.image.url"
            [alt]="active.name"
            class="card-preview__float-image"
          />
        </div>
      }
    }
  `,
  styles: `
    .card-preview__float {
      position: fixed;
      z-index: 1200;
      pointer-events: none;
      width: 248px;
      border: 1px solid var(--border-subtle);
      background: var(--surface-card);
      box-shadow: 0 14px 32px -8px rgba(0, 0, 0, 0.55);
      animation: cardPopIn 0.12s var(--ease-out);
      border-radius: var(--radius-md);

      &.is-landscape {
        width: 330px;
      }
    }

    .card-preview__float-image { display: block; width: 100%; height: auto; }

    .card-preview__backdrop {
      position: fixed; inset: 0; z-index: 1300; background: var(--overlay-bg);
      display: grid; place-items: center; padding: 1.25rem; animation: cardPopIn 0.14s var(--ease-out);
    }

    .card-preview__modal {
      width: min(340px, 100%); background: var(--surface-card);
      border: 1px solid var(--border-subtle); box-shadow: var(--shadow-lg); overflow: hidden;
      border-radius: var(--radius-md);
    }

    .card-preview__header {
      display: flex; align-items: center; justify-content: space-between; gap: 0.5rem;
      padding: 0.375rem 0.5rem 0.375rem 0.875rem; background: var(--surface-subtle); color: var(--text-primary);
    }

    .card-preview__title {
      font-family: var(--font-display); font-size: 1.0625rem; font-weight: 800;
 overflow-wrap: anywhere;
    }

    .card-preview__close { color: var(--text-primary); padding: 0 0.375rem; &:hover { color: var(--accent); } }

    .card-preview__image {
      display: block; width: 100%; height: auto; background: var(--surface-card);
      &.is-landscape { max-height: 75dvh; object-fit: contain; }
    }

    @keyframes cardPopIn {
      from { opacity: 0; transform: translateY(4px) scale(0.97); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LorcanaCardPreviewComponent {
  private readonly cardImages = inject(LorcanaCardImagesService);
  readonly preview = this.cardImages.activePreview;

  readonly position = computed(() => {
    const active = this.preview();
    if (!active || active.pinned || typeof window === 'undefined') {
      return { left: 0, top: 0 };
    }

    const isLandscape = active.image.orientation === 'landscape';
    const cardW = isLandscape ? 334 : 252;
    const cardH = isLandscape ? 240 : 352;
    const offset = 18;
    const margin = 12;

    let left = active.x + offset;
    if (left + cardW > window.innerWidth - margin) {
      left = Math.max(margin, active.x - cardW - offset);
    }

    let top = active.y - 40;
    if (top + cardH > window.innerHeight - margin) {
      top = Math.max(margin, window.innerHeight - cardH - margin);
    }
    if (top < margin) {
      top = margin;
    }

    return { left, top };
  });

  @HostListener('window:keydown.escape')
  onEscape(): void {
    if (this.preview()) {
      this.close();
    }
  }

  close(): void {
    this.cardImages.clear();
  }
}
