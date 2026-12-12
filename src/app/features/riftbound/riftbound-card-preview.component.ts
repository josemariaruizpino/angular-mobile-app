import { ChangeDetectionStrategy, Component, HostListener, computed, inject } from '@angular/core';
import { RiftboundCardImagesService } from '../../core/services/riftbound-card-images.service';
import { IconComponent } from '../../shared/components/icon/icon.component';

@Component({
  selector: 'app-riftbound-card-preview',
  standalone: true,
  imports: [IconComponent],
  template: `
    @if (preview(); as active) {
      @if (active.pinned) {
        <!-- Modal táctil / al hacer clic -->
        <div
          class="card-preview-backdrop"
          role="dialog"
          aria-modal="true"
          [attr.aria-label]="'Vista previa de ' + active.name"
          (click)="close()"
        >
          <div class="card-preview-modal" (click)="$event.stopPropagation()">
            <div class="modal-head">
              <span class="modal-title">{{ active.name }}</span>
              <button
                type="button"
                class="modal-close-btn touch-target"
                aria-label="Cerrar vista previa"
                (click)="close()"
              >
                <app-icon name="close" [size]="20" />
              </button>
            </div>
            <img
              [src]="active.image.url"
              [alt]="active.name"
              class="modal-card-img"
              [class.is-landscape]="active.image.orientation === 'landscape'"
            />
          </div>
        </div>
      } @else {
        <!-- Tooltip flotante al hacer hover (estilo RiftDecks) -->
        <div
          class="card-hover-float"
          [class.is-landscape]="active.image.orientation === 'landscape'"
          [style.left.px]="position().left"
          [style.top.px]="position().top"
          aria-hidden="true"
        >
          <img
            [src]="active.image.url"
            [alt]="active.name"
            class="hover-card-img"
          />
        </div>
      }
    }
  `,
  styles: `
    .card-hover-float {
      position: fixed;
      z-index: 1200;
      pointer-events: none;
      width: 248px;
      border: 2px solid var(--text-primary);
      background: var(--text-primary);
      box-shadow: 0 14px 32px -8px rgba(0, 0, 0, 0.55);
      animation: cardPopIn 0.12s var(--ease-out);

      &.is-landscape {
        width: 330px;
      }
    }

    .hover-card-img {
      display: block;
      width: 100%;
      height: auto;
    }

    .card-preview-backdrop {
      position: fixed;
      inset: 0;
      z-index: 1300;
      background: var(--overlay-bg);
      display: grid;
      place-items: center;
      padding: 1.25rem;
      animation: cardPopIn 0.14s var(--ease-out);
    }

    .card-preview-modal {
      width: min(340px, 100%);
      background: var(--surface-card);
      border: 3px solid var(--text-primary);
      box-shadow: var(--shadow-lg);
      overflow: hidden;
    }

    .modal-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      padding: 0.375rem 0.5rem 0.375rem 0.875rem;
      background: var(--text-primary);
      color: var(--bg-app);
    }

    .modal-title {
      font-family: var(--font-display);
      font-size: 1.25rem;
      font-weight: 800;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      overflow-wrap: anywhere;
    }

    .modal-close-btn {
      color: var(--bg-app);
      padding: 0 0.375rem;

      &:hover {
        color: var(--accent);
      }
    }

    .modal-card-img {
      display: block;
      width: 100%;
      height: auto;
      background: var(--text-primary);

      &.is-landscape {
        max-height: 75dvh;
        object-fit: contain;
      }
    }

    @keyframes cardPopIn {
      from {
        opacity: 0;
        transform: translateY(4px) scale(0.97);
      }
      to {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RiftboundCardPreviewComponent {
  private readonly cardImages = inject(RiftboundCardImagesService);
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
