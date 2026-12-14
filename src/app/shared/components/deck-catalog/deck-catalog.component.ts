import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TranslationKey } from '../../../core/data/translations';
import { GameId } from '../../../core/models/game.model';
import { BackLinkComponent } from '../back-link/back-link.component';
import { FavoriteButtonComponent } from '../favorite-button/favorite-button.component';
import { IconComponent } from '../icon/icon.component';
import { TranslatePipe } from '../../pipes/translate.pipe';

/** Botón de filtro; con `color` lleva muestra y con `count`, el número de mazos. */
export interface CatalogOption {
  id: string;
  label: string;
  color?: string;
  /** Símbolo que sustituye al punto de color. */
  icon?: string;
  count?: number;
}

export interface CatalogDeck {
  slug: string;
  title: string;
  subtitle?: string;
  /** Texto bajo el nombre: tintas, tipos o dominios. Magic no lo usa: bastan los colores de la franja. */
  traits?: string;
  style: string;
  tier?: string;
  /** Presencia en el meta, p. ej. "14.8%". */
  share: string;
  /** Colores de la franja lateral. */
  colors: readonly string[];
  imageUrl: string;
  favorite: { name: string; subtitle: string };
}

/** Franja vertical repartida a partes iguales entre todos los colores del mazo. */
function toStripe(colors: readonly string[]): string {
  const part = 100 / colors.length;
  const stops = colors.map((color, i) => `${color} ${i * part}% ${(i + 1) * part}%`);
  return `linear-gradient(${stops.join(', ')})`;
}

/** Listado de mazos común a los cinco juegos: cabecera, filtros y rejilla de tarjetas. */
@Component({
  selector: 'app-deck-catalog',
  standalone: true,
  imports: [NgTemplateOutlet, RouterLink, IconComponent, BackLinkComponent, FavoriteButtonComponent, TranslatePipe],
  templateUrl: './deck-catalog.component.html',
  styleUrl: './deck-catalog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DeckCatalogComponent {
  readonly game = input.required<GameId>();
  /** Ruta base de las guías, p. ej. "/riftbound". */
  readonly guidePath = input.required<string>();
  readonly heading = input.required<string>();
  readonly description = input.required<string>();
  readonly searchPlaceholder = input.required<string>();
  readonly query = input('');

  readonly swatches = input<readonly CatalogOption[]>([]);
  readonly swatchesLabel = input('');
  readonly selectedSwatch = input('all');
  /** Magic: formatos en un selector de una fila y todos los filtros por encima del buscador. */
  readonly segmented = input(false);
  readonly styleOptions = input.required<readonly CatalogOption[]>();
  readonly selectedStyle = input('all');
  readonly filtered = input(false);

  readonly decks = input.required<readonly CatalogDeck[]>();
  /** Mayor presencia del juego: la barra no se reescala al filtrar. */
  readonly maxShare = input.required<number>();
  readonly countKey = input<TranslationKey>('catalog.resultCount');
  readonly emptyTitle = input.required<string>();
  readonly emptyText = input.required<string>();
  /** Zona de la imagen que se ve en la tarjeta. */
  readonly artPosition = input('center top');

  readonly queryChange = output<string>();
  readonly swatchPick = output<string>();
  readonly stylePick = output<string>();
  readonly clearFilters = output<void>();

  /** De más a menos jugado. */
  protected readonly cards = computed(() =>
    [...this.decks()]
      .sort((a, b) => parseFloat(b.share) - parseFloat(a.share))
      .map((deck) => ({
        ...deck,
        link: `${this.guidePath()}/${deck.slug}`,
        stripe: toStripe(deck.colors),
        ratio: parseFloat(deck.share) / this.maxShare()
      }))
  );

  onSearch(event: Event): void {
    this.queryChange.emit((event.target as HTMLInputElement).value);
  }
}
