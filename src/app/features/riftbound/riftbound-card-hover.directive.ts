import { Directive, computed, inject, input } from '@angular/core';
import { RiftboundCardImagesService } from '../../core/services/riftbound-card-images.service';

@Directive({
  selector: '[appRiftboundCardHover]',
  standalone: true,
  host: {
    '[class.has-card-preview]': 'hasImage()',
    '(pointerenter)': 'onPointerEnter($event)',
    '(pointermove)': 'onPointerMove($event)',
    '(pointerleave)': 'onPointerLeave($event)',
    '(click)': 'onClick($event)'
  }
})
export class RiftboundCardHoverDirective {
  private readonly cardImages = inject(RiftboundCardImagesService);

  readonly cardName = input.required<string>({ alias: 'appRiftboundCardHover' });

  readonly hasImage = computed(() => !!this.cardImages.getCardImage(this.cardName()));

  onPointerEnter(event: PointerEvent): void {
    if (event.pointerType === 'touch') return;
    if (!this.hasImage()) return;
    this.cardImages.showHover(this.cardName(), event.clientX, event.clientY);
  }

  onPointerMove(event: PointerEvent): void {
    if (event.pointerType === 'touch') return;
    if (!this.hasImage()) return;
    this.cardImages.updatePosition(event.clientX, event.clientY);
  }

  onPointerLeave(event: PointerEvent): void {
    if (event.pointerType === 'touch') return;
    this.cardImages.hideHover();
  }

  onClick(event: MouseEvent): void {
    if (!this.hasImage()) return;
    event.stopPropagation();
    this.cardImages.pinPreview(this.cardName());
  }
}
