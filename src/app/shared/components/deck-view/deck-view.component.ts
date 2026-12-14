import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { TranslationKey } from '../../../core/data/translations';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { IconComponent } from '../icon/icon.component';
import { CARD_PREVIEW, CardPreviewHoverDirective } from '../matchups/card-preview';
import { DeckEventComponent } from '../deck-event/deck-event.component';

export interface DeckViewEntry {
  name: string;
  quantity: number;
  tag?: string;
  image?: { url: string; orientation?: string };
}

export interface DeckViewGroup {
  id: string;
  titleKey?: TranslationKey;
  /** Nombre propio del grupo cuando no se traduce. */
  title?: string;
  copies: number;
  entries: DeckViewEntry[];
}

/** Lista de cartas en modo lista o visual. El resumen del mazo se proyecta en la cabecera. */
@Component({
  selector: 'app-deck-view',
  standalone: true,
  imports: [DeckEventComponent, IconComponent, TranslatePipe, CardPreviewHoverDirective],
  templateUrl: './deck-view.component.html',
  styleUrl: './deck-view.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DeckViewComponent {
  private readonly preview = inject(CARD_PREVIEW);

  readonly heading = input.required<string>();
  readonly groups = input.required<DeckViewGroup[]>();
  readonly copyText = input.required<string>();
  readonly copyKey = input<TranslationKey>('common.copyList');
  readonly copiedKey = input<TranslationKey>('common.listCopied');
  readonly event = input<string | undefined>(undefined);
  readonly sourceUrl = input<string | undefined>(undefined);
  readonly sourceName = input<string | undefined>(undefined);

  readonly viewMode = signal<'list' | 'visual'>('list');
  readonly copied = signal(false);

  setViewMode(mode: 'list' | 'visual'): void {
    this.preview.hide();
    this.viewMode.set(mode);
  }

  openCard(cardName: string): void {
    this.preview.pin(cardName);
  }

  copy(): void {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;

    navigator.clipboard.writeText(this.copyText()).then(() => {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    });
  }
}
