import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RiftboundService } from '../../core/services/riftbound.service';
import { RiftboundArchetype, RiftboundDomain } from '../../core/models/riftbound.model';
import { CatalogDeck, CatalogOption, DeckCatalogComponent } from '../../shared/components/deck-catalog/deck-catalog.component';
import { splitDeckName } from '../../shared/components/matchups/deck-name';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';


@Component({
  selector: 'app-riftbound',
  standalone: true,
  imports: [DeckCatalogComponent, TranslatePipe],
  templateUrl: './riftbound.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RiftboundComponent {
  protected readonly riftboundService = inject(RiftboundService);

  protected readonly swatches: readonly CatalogOption[] = ['Fury', 'Calm', 'Mind', 'Body', 'Chaos', 'Order'].map(
    (domain) => ({ id: domain, label: domain, icon: `images/runes/${domain.toLowerCase()}.svg` })
  );
  protected readonly styleOptions: readonly CatalogOption[] = ['Aggro', 'Tempo', 'Midrange', 'Control', 'Combo'].map(
    (style) => ({ id: style, label: style })
  );

  protected readonly decks = computed<CatalogDeck[]>(() =>
    this.riftboundService.filteredDecks().map((deck) => ({
      slug: deck.slug,
      ...splitDeckName(deck.name),
      traits: deck.domains.join(' y '),
      style: deck.archetypeType,
      tier: deck.tier,
      share: deck.metaPercentage,
      colors: deck.domains.map((domain) => `var(--dom-${domain.toLowerCase()})`),
      imageUrl: deck.imageUrl,
      favorite: { name: deck.name, subtitle: `Tier ${deck.tier} · ${deck.archetypeType}` }
    }))
  );

  protected readonly maxShare = computed(() =>
    Math.max(...this.riftboundService.decks().map((deck) => parseFloat(deck.metaPercentage)))
  );

  protected readonly filtered = computed(
    () =>
      !!this.riftboundService.searchQuery() ||
      this.riftboundService.filterDomain() !== 'all' ||
      this.riftboundService.filterArchetype() !== 'all'
  );

  /** Volver a pulsar un filtro activo lo desactiva. */
  protected toggleSwatch(id: string): void {
    this.riftboundService.setDomain(this.riftboundService.filterDomain() === id ? 'all' : (id as RiftboundDomain));
  }

  protected toggleStyle(id: string): void {
    this.riftboundService.setFilter(
      this.riftboundService.filterArchetype() === id ? 'all' : (id as RiftboundArchetype)
    );
  }

  protected clear(): void {
    this.riftboundService.setSearch('');
    this.riftboundService.setFilter('all');
    this.riftboundService.setDomain('all');
  }
}
