import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { CyberpunkService } from '../../core/services/cyberpunk.service';
import { CyberpunkColor } from '../../core/models/cyberpunk.model';
import { CatalogDeck, CatalogOption, DeckCatalogComponent } from '../../shared/components/deck-catalog/deck-catalog.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

const RAM_COLORS: Record<CyberpunkColor, string> = {
  Red: '#e11d48',
  Blue: '#0284c7',
  Green: '#16a34a',
  Yellow: '#eab308'
};


@Component({
  selector: 'app-cyberpunk',
  standalone: true,
  imports: [DeckCatalogComponent, TranslatePipe],
  templateUrl: './cyberpunk.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CyberpunkComponent {
  protected readonly cyberpunkService = inject(CyberpunkService);

  protected readonly swatches: readonly CatalogOption[] = Object.entries(RAM_COLORS).map(([id, color]) => ({
    id,
    label: id,
    color
  }));
  protected readonly styleOptions: readonly CatalogOption[] = ['Aggro', 'Tempo', 'Midrange', 'Control', 'Combo'].map(
    (style) => ({ id: style.toLowerCase(), label: style })
  );

  protected readonly decks = computed<CatalogDeck[]>(() =>
    this.cyberpunkService.filteredDecks().map((deck) => ({
      slug: deck.slug,
      title: deck.shortName,
      subtitle: deck.name,
      traits: `${deck.colors.join(' y ')} · RAM ${deck.ramCode}`,
      favorite: { name: deck.shortName, subtitle: `Tier ${deck.tier} · RAM ${deck.ramCode}` },
      style: deck.archetypeType,
      tier: deck.tier,
      share: deck.metaPercentage,
      colors: deck.colors.map((color) => RAM_COLORS[color]),
      imageUrl: deck.imageUrl
    }))
  );
  protected readonly maxShare = computed(() =>
    Math.max(...this.cyberpunkService.decks().map((deck) => parseFloat(deck.metaPercentage)))
  );

  protected readonly filtered = computed(
    () =>
      !!this.cyberpunkService.searchQuery() ||
      this.cyberpunkService.filterColor() !== 'all' ||
      this.cyberpunkService.filterArchetype() !== 'all'
  );

  /** Volver a pulsar un filtro activo lo desactiva. */
  protected toggleSwatch(id: string): void {
    this.cyberpunkService.setColor(this.cyberpunkService.filterColor() === id ? 'all' : (id as CyberpunkColor));
  }

  protected toggleStyle(id: string): void {
    this.cyberpunkService.setFilter(this.cyberpunkService.filterArchetype() === id ? 'all' : id);
  }

  protected clear(): void {
    this.cyberpunkService.setSearch('');
    this.cyberpunkService.setFilter('all');
    this.cyberpunkService.setColor('all');
  }
}
