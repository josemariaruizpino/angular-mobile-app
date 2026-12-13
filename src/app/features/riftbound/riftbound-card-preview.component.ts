import { ChangeDetectionStrategy, Component, HostListener, computed, inject } from '@angular/core';
import { RiftboundCardImagesService } from '../../core/services/riftbound-card-images.service';
import { IconComponent } from '../../shared/components/icon/icon.component';

@Component({
  selector: 'app-riftbound-card-preview',
  standalone: true,
  imports: [IconComponent],
  templateUrl: './riftbound-card-preview.component.html',
  styleUrl: './riftbound-card-preview.component.scss',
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
