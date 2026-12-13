import { Directive, InjectionToken, Provider, ProviderToken, computed, inject, input } from '@angular/core';

/** Vista previa de cartas del juego activo. Cada guía provee la suya. */
export interface CardPreview {
  hasImage(cardName: string): boolean;
  show(cardName: string, x: number, y: number): void;
  move(x: number, y: number): void;
  hide(): void;
  pin(cardName: string): void;
}

export const CARD_PREVIEW = new InjectionToken<CardPreview>('CARD_PREVIEW');

interface CardImagesService {
  getCardImage(cardName: string): unknown;
  showHover(cardName: string, x: number, y: number): void;
  updatePosition(x: number, y: number): void;
  hideHover(): void;
  pinPreview(cardName: string): void;
}

export function provideCardPreview(token: ProviderToken<CardImagesService>): Provider {
  return {
    provide: CARD_PREVIEW,
    useFactory: (): CardPreview => {
      const images = inject(token);
      return {
        hasImage: (name) => !!images.getCardImage(name),
        show: (name, x, y) => images.showHover(name, x, y),
        move: (x, y) => images.updatePosition(x, y),
        hide: () => images.hideHover(),
        pin: (name) => images.pinPreview(name)
      };
    }
  };
}

@Directive({
  selector: '[appCardPreviewHover]',
  standalone: true,
  host: {
    '[class.has-card-preview]': 'hasImage()',
    '(pointerenter)': 'onPointerEnter($event)',
    '(pointermove)': 'onPointerMove($event)',
    '(pointerleave)': 'onPointerLeave($event)',
    '(click)': 'onClick($event)'
  }
})
export class CardPreviewHoverDirective {
  private readonly preview = inject(CARD_PREVIEW);

  readonly cardName = input.required<string>({ alias: 'appCardPreviewHover' });

  readonly hasImage = computed(() => this.preview.hasImage(this.cardName()));

  onPointerEnter(event: PointerEvent): void {
    if (event.pointerType === 'touch' || !this.hasImage()) return;
    this.preview.show(this.cardName(), event.clientX, event.clientY);
  }

  onPointerMove(event: PointerEvent): void {
    if (event.pointerType === 'touch' || !this.hasImage()) return;
    this.preview.move(event.clientX, event.clientY);
  }

  onPointerLeave(event: PointerEvent): void {
    if (event.pointerType === 'touch') return;
    this.preview.hide();
  }

  onClick(event: MouseEvent): void {
    if (!this.hasImage()) return;
    event.stopPropagation();
    this.preview.pin(this.cardName());
  }
}
