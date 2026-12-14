import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { SideboardService } from '../../core/services/sideboard.service';
import { MAGIC_FORMATS, getMagicFormatLabel } from '../../core/data/magic-formats';
import { MagicFormat } from '../../core/models/sideboard.model';
import { CatalogDeck, CatalogOption, DeckCatalogComponent } from '../../shared/components/deck-catalog/deck-catalog.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-sideboard-list',
  standalone: true,
  imports: [DeckCatalogComponent, TranslatePipe],
  templateUrl: './sideboard-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SideboardListComponent {
  protected readonly sideboardService = inject(SideboardService);

  protected readonly formatLabel = computed(() => getMagicFormatLabel(this.sideboardService.selectedFormat()));

  protected readonly swatches = computed<CatalogOption[]>(() =>
    MAGIC_FORMATS.map((format) => ({
      id: format.id,
      label: format.label,
      color: `var(--fmt-${format.id})`,
      count: this.sideboardService.formatCounts()[format.id]
    }))
  );
  protected readonly styleOptions: readonly CatalogOption[] = ['Aggro', 'Control', 'Midrange', 'Combo', 'Ramp'].map(
    (style) => ({ id: style, label: style })
  );

  protected readonly decks = computed<CatalogDeck[]>(() =>
    this.sideboardService.filteredDecks().map((deck) => ({
      slug: deck.slug,
      title: deck.name,
      style: deck.archetypeType,
      share: deck.metaPercentage,
      colors: deck.colors.map((color) => `var(--mana-swatch-${color.toLowerCase()})`),
      imageUrl: deck.imageUrl,
      favorite: { name: deck.name, subtitle: `${this.formatLabel()} · ${deck.archetypeType}` }
    }))
  );

  protected readonly maxShare = computed(() =>
    Math.max(
      ...this.sideboardService
        .decks()
        .filter((deck) => (deck.format ?? 'pauper') === this.sideboardService.selectedFormat())
        .map((deck) => parseFloat(deck.metaPercentage))
    )
  );

  /** El formato siempre hay uno elegido: no cuenta como filtro. */
  protected readonly filtered = computed(
    () => !!this.sideboardService.searchQuery() || this.sideboardService.filterArchetype() !== 'all'
  );

  protected toggleSwatch(id: string): void {
    this.sideboardService.setFormat(id as MagicFormat);
  }

  protected toggleStyle(id: string): void {
    this.sideboardService.setFilter(this.sideboardService.filterArchetype() === id ? 'all' : id);
  }

  protected clear(): void {
    this.sideboardService.setSearch('');
    this.sideboardService.setFilter('all');
  }
}
