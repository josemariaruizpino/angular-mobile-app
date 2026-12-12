import { Directive, HostBinding, HostListener, inject, input } from '@angular/core';
import { LorcanaCardImagesService } from '../../core/services/lorcana-card-images.service';

@Directive({
  selector: '[appLorcanaCardHover]',
  standalone: true
})
export class LorcanaCardHoverDirective {
  private readonly cardImages = inject(LorcanaCardImagesService);

  readonly cardName = input.required<string>({ alias: 'appLorcanaCardHover' });

  @HostBinding('class.has-card-preview')
  get hasImage(): boolean {
    return !!this.cardImages.getCardImage(this.cardName());
  }

  @HostListener('mouseenter', ['$event'])
  onMouseEnter(event: MouseEvent): void {
    if (typeof matchMedia === 'function' && !matchMedia('(hover: hover)').matches) return;
    this.cardImages.showHover(this.cardName(), event.clientX, event.clientY);
  }

  @HostListener('mousemove', ['$event'])
  onMouseMove(event: MouseEvent): void {
    if (typeof matchMedia === 'function' && !matchMedia('(hover: hover)').matches) return;
    this.cardImages.updatePosition(event.clientX, event.clientY);
  }

  @HostListener('mouseleave')
  onMouseLeave(): void {
    this.cardImages.hideHover();
  }

  @HostListener('click')
  onClick(): void {
    if (this.hasImage) {
      this.cardImages.pinPreview(this.cardName());
    }
  }
}
