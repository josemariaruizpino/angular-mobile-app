import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { PokemonService } from '../../core/services/pokemon.service';
import { PokemonEnergyType } from '../../core/models/pokemon.model';
import { CatalogDeck, CatalogOption, DeckCatalogComponent } from '../../shared/components/deck-catalog/deck-catalog.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

const ENERGY_COLORS: Record<PokemonEnergyType, string> = {
  Dragon: '#b45309',
  Psychic: '#9333ea',
  Darkness: '#475569',
  Fighting: '#c2410c',
  Grass: '#16a34a',
  Fire: '#dc2626',
  Water: '#0284c7',
  Lightning: '#eab308',
  Metal: '#64748b',
  Colorless: '#9ca3af'
};


const FILTER_TYPES: readonly PokemonEnergyType[] = ['Dragon', 'Psychic', 'Darkness', 'Fighting', 'Grass', 'Colorless'];

@Component({
  selector: 'app-pokemon',
  standalone: true,
  imports: [DeckCatalogComponent, TranslatePipe],
  templateUrl: './pokemon.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PokemonComponent {
  protected readonly pokemonService = inject(PokemonService);

  protected readonly swatches: readonly CatalogOption[] = FILTER_TYPES.map((id) => ({
    id,
    label: id,
    color: ENERGY_COLORS[id]
  }));
  protected readonly styleOptions: readonly CatalogOption[] = ['Aggro', 'Tempo', 'Midrange', 'Control', 'Combo'].map(
    (style) => ({ id: style.toLowerCase(), label: style })
  );

  protected readonly decks = computed<CatalogDeck[]>(() =>
    this.pokemonService.filteredDecks().map((deck) => ({
      slug: deck.slug,
      title: deck.name,
      traits: deck.types.join(' y '),
      favorite: { name: deck.name, subtitle: `Tier ${deck.tier} · ${deck.archetypeType}` },
      style: deck.archetypeType,
      tier: deck.tier,
      share: deck.metaPercentage,
      colors: deck.types.map((color) => ENERGY_COLORS[color]),
      imageUrl: deck.imageUrl
    }))
  );
  protected readonly maxShare = computed(() =>
    Math.max(...this.pokemonService.decks().map((deck) => parseFloat(deck.metaPercentage)))
  );

  protected readonly filtered = computed(
    () =>
      !!this.pokemonService.searchQuery() ||
      this.pokemonService.filterType() !== 'all' ||
      this.pokemonService.filterArchetype() !== 'all'
  );

  /** Volver a pulsar un filtro activo lo desactiva. */
  protected toggleSwatch(id: string): void {
    this.pokemonService.setEnergyType(this.pokemonService.filterType() === id ? 'all' : (id as PokemonEnergyType));
  }

  protected toggleStyle(id: string): void {
    this.pokemonService.setFilter(this.pokemonService.filterArchetype() === id ? 'all' : id);
  }

  protected clear(): void {
    this.pokemonService.setSearch('');
    this.pokemonService.setFilter('all');
    this.pokemonService.setEnergyType('all');
  }
}
