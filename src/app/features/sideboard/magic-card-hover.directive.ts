import { Directive, HostListener, inject, input } from '@angular/core';
import { MagicCardImagesService } from '../../core/services/magic-card-images.service';

@Directive({
  selector: '[appMagicCardHover]',
  standalone: true,
  host: {
    class: 'magic-card-hover-trigger'
  }
})
export class MagicCardHoverDirective {
  private readonly cardImages = inject(MagicCardImagesService);
  readonly cardName = input.required<string>({ alias: 'appMagicCardHover' });

  @HostListener('pointerenter', ['$event'])
  onPointerEnter(event: PointerEvent): void {
    if (event.pointerType === 'touch') return;
    this.cardImages.showHover(this.cardName(), event.clientX, event.clientY);
  }

  @HostListener('pointermove', ['$event'])
  onPointerMove(event: PointerEvent): void {
    if (event.pointerType === 'touch') return;
    this.cardImages.moveHover(event.clientX, event.clientY);
  }

  @HostListener('pointerleave')
  onPointerLeave(): void {
    this.cardImages.hideHover();
  }

  @HostListener('click', ['$event'])
  onClick(event: MouseEvent): void {
    event.stopPropagation();
    this.cardImages.pinPreview(this.cardName());
  }
}
