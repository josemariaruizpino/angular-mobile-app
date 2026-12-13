import { ChangeDetectionStrategy, Component, HostListener, computed, inject } from '@angular/core';
import { MagicCardImagesService } from '../../core/services/magic-card-images.service';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-magic-card-preview',
  standalone: true,
  imports: [IconComponent, TranslatePipe],
  template: `
    @if (preview(); as state) {
      @if (state.pinned) {
        <div
          class="card-preview__backdrop"
          (click)="close()"
          role="dialog"
          aria-modal="true"
          [attr.aria-label]="state.name"
        >
          <div class="card-preview__modal" (click)="$event.stopPropagation()">
            <button
              type="button"
              class="card-preview__close touch-target"
              (click)="close()"
              [attr.aria-label]="'common.closePreview' | t"
            >
              <app-icon name="close" [size]="20" />
            </button>
            <img [src]="state.image.url" [alt]="state.name" class="card-preview__image" />
            <div class="card-preview__caption">
              <strong>{{ state.name }}</strong>
              @if (state.image.typeLine) {
                <span>{{ state.image.typeLine }}</span>
              }
            </div>
          </div>
        </div>
      } @else {
        <div
          class="card-preview__float"
          [style.left.px]="tooltipPos().left"
          [style.top.px]="tooltipPos().top"
          aria-hidden="true"
        >
          <img [src]="state.image.url" [alt]="state.name" class="card-preview__float-image" />
        </div>
      }
    }
  `,
  styles: `
    .card-preview__float {
      position: fixed;
      z-index: 90;
      width: 248px;
      pointer-events: none;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 14px 36px rgba(0, 0, 0, 0.45);
      border: 1px solid var(--border-subtle);
      background: var(--surface-subtle);
    }

    .card-preview__float-image {
      display: block;
      width: 100%;
      height: auto;
    }

    .card-preview__backdrop {
      position: fixed;
      inset: 0;
      z-index: 95;
      background: var(--overlay-bg);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1rem;
    }

    .card-preview__modal {
      position: relative;
      max-width: 340px;
      width: 100%;
      background: var(--surface-card);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-md);
      padding: 0.75rem;
      display: flex;
      flex-direction: column;
      gap: 0.625rem;
    }

    .card-preview__close {
      position: absolute;
      top: 0.5rem;
      right: 0.5rem;
      width: 36px;
      height: 36px;
      border-radius: var(--radius-full);
      border: 1px solid var(--border-subtle);
      background: var(--surface-card);
      color: var(--text-primary);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }

    .card-preview__image {
      width: 100%;
      border-radius: 10px;
      display: block;
    }

    .card-preview__caption {
      display: flex;
      flex-direction: column;
      text-align: center;
      font-size: 0.85rem;
      color: var(--text-secondary);
      strong {
        font-family: var(--font-display);
        font-size: 1.0625rem;
        color: var(--text-primary);
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MagicCardPreviewComponent {
  private readonly cardImages = inject(MagicCardImagesService);
  readonly preview = this.cardImages.preview;

  readonly tooltipPos = computed(() => {
    const state = this.preview();
    if (!state || typeof window === 'undefined') return { left: 16, top: 16 };
    const cardW = 248;
    const cardH = 346;
    const offset = 18;
    const left =
      state.x + offset + cardW > window.innerWidth
        ? Math.max(12, state.x - cardW - offset)
        : state.x + offset;
    const top = Math.min(
      Math.max(12, state.y - cardH / 2),
      Math.max(12, window.innerHeight - cardH - 12)
    );
    return { left, top };
  });

  @HostListener('window:keydown.escape')
  close(): void {
    this.cardImages.clear();
  }
}
