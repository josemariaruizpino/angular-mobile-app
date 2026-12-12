import { Directive, HostBinding, HostListener, inject, input } from '@angular/core';
import { CyberpunkCardImagesService } from '../../core/services/cyberpunk-card-images.service';

@Directive({
  selector: '[appCyberpunkCardHover]',
  standalone: true
})
export class CyberpunkCardHoverDirective {
  private readonly cardImages = inject(CyberpunkCardImagesService);

  readonly cardName = input.required<string>({ alias: 'appCyberpunkCardHover' });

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
