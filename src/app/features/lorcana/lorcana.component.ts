import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { LorcanaService } from '../../core/services/lorcana.service';
import { LorcanaInk } from '../../core/models/lorcana.model';
import { CatalogDeck, CatalogOption, DeckCatalogComponent } from '../../shared/components/deck-catalog/deck-catalog.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

const INK_COLORS: Record<LorcanaInk, string> = {
  Amber: '#d97706',
  Amethyst: '#7c3aed',
  Emerald: '#059669',
  Ruby: '#dc2626',
  Sapphire: '#0284c7',
  Steel: '#64748b'
};


@Component({
  selector: 'app-lorcana',
  standalone: true,
  imports: [DeckCatalogComponent, TranslatePipe],
  templateUrl: './lorcana.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LorcanaComponent {
  protected readonly lorcanaService = inject(LorcanaService);

  protected readonly swatches: readonly CatalogOption[] = Object.keys(INK_COLORS).map((id) => ({
    id,
    label: id,
    icon: `images/inks/${id.toLowerCase()}.svg`
  }));
  protected readonly styleOptions: readonly CatalogOption[] = ['Aggro', 'Tempo', 'Midrange', 'Control', 'Combo'].map(
    (style) => ({ id: style.toLowerCase(), label: style })
  );

  protected readonly decks = computed<CatalogDeck[]>(() =>
    this.lorcanaService.filteredDecks().map((deck) => ({
      slug: deck.slug,
      title: deck.name,
      traits: deck.inks.join(' y '),
      favorite: { name: deck.name, subtitle: `Tier ${deck.tier} · ${deck.inks.join(' / ')}` },
      style: deck.archetypeType,
      tier: deck.tier,
      share: deck.metaPercentage,
      colors: deck.inks.map((color) => INK_COLORS[color]),
      imageUrl: deck.imageUrl
    }))
  );
  protected readonly maxShare = computed(() =>
    Math.max(...this.lorcanaService.decks().map((deck) => parseFloat(deck.metaPercentage)))
  );

  protected readonly filtered = computed(
    () =>
      !!this.lorcanaService.searchQuery() ||
      this.lorcanaService.filterInk() !== 'all' ||
      this.lorcanaService.filterArchetype() !== 'all'
  );

  /** Volver a pulsar un filtro activo lo desactiva. */
  protected toggleSwatch(id: string): void {
    this.lorcanaService.setInk(this.lorcanaService.filterInk() === id ? 'all' : (id as LorcanaInk));
  }

  protected toggleStyle(id: string): void {
    this.lorcanaService.setFilter(this.lorcanaService.filterArchetype() === id ? 'all' : id);
  }

  protected clear(): void {
    this.lorcanaService.setSearch('');
    this.lorcanaService.setFilter('all');
    this.lorcanaService.setInk('all');
  }
}
