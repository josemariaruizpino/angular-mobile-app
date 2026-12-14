import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { IconComponent } from '../icon/icon.component';

/** Puesto ("#2", "#1 (9-0)") o solo récord ("4-1"); una fecha no encaja. */
const RESULT = /^(#\d+|\d{1,2}-\d{1,2}(-\d{1,2})?$)/;

/** Etiqueta con el torneo en el que se jugó una lista. */
@Component({
  selector: 'app-deck-event',
  standalone: true,
  imports: [IconComponent],
  templateUrl: './deck-event.component.html',
  styleUrl: './deck-event.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DeckEventComponent {
  /** "Torneo · resultado · jugador · fecha"; solo el torneo es obligatorio. */
  readonly event = input.required<string>();

  readonly details = computed(() => {
    const [name, ...rest] = this.event().split(' · ');
    const result = rest.find((part) => RESULT.test(part));
    return { name, result, meta: rest.filter((part) => part !== result).join(' · ') };
  });
}
