import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Isotipo de TCG WORLD. Toma el color del texto y mide --brand-mark-size. */
@Component({
  selector: 'app-brand-mark',
  standalone: true,
  template: '',
  styleUrl: './brand-mark.component.scss',
  host: { 'aria-hidden': 'true' },
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class BrandMarkComponent {}
