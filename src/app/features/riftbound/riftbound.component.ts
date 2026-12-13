import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RiftboundService } from '../../core/services/riftbound.service';
import { RiftboundArchetype, RiftboundDomain } from '../../core/models/riftbound.model';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { BackLinkComponent } from '../../shared/components/back-link/back-link.component';
import { FavoriteButtonComponent } from '../../shared/components/favorite-button/favorite-button.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';
import { splitDeckName } from '../../shared/components/matchups/deck-name';

@Component({
  selector: 'app-riftbound',
  standalone: true,
  imports: [RouterLink, IconComponent, BackLinkComponent, FavoriteButtonComponent, TranslatePipe],
  templateUrl: './riftbound.component.html',
  styleUrl: './riftbound.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RiftboundComponent {
  readonly riftboundService = inject(RiftboundService);

  readonly domains: readonly RiftboundDomain[] = ['Fury', 'Calm', 'Mind', 'Body', 'Chaos', 'Order'];
  readonly styles: readonly RiftboundArchetype[] = ['Aggro', 'Tempo', 'Midrange', 'Control', 'Combo'];

  /** Leyendas filtradas, de más a menos jugada. */
  readonly legends = computed(() => {
    const maxShare = Math.max(...this.riftboundService.decks().map((d) => parseFloat(d.metaPercentage)));
    return [...this.riftboundService.filteredDecks()]
      .sort((a, b) => parseFloat(b.metaPercentage) - parseFloat(a.metaPercentage))
      .map((deck) => ({
        deck,
        ...splitDeckName(deck.name),
        shareRatio: parseFloat(deck.metaPercentage) / maxShare
      }));
  });

  readonly hasFilters = computed(
    () =>
      !!this.riftboundService.searchQuery() ||
      this.riftboundService.filterDomain() !== 'all' ||
      this.riftboundService.filterArchetype() !== 'all'
  );

  onSearch(event: Event): void {
    this.riftboundService.setSearch((event.target as HTMLInputElement).value);
  }

  /** Volver a pulsar un filtro activo lo desactiva. */
  toggleStyle(style: RiftboundArchetype): void {
    this.riftboundService.setFilter(this.riftboundService.filterArchetype() === style ? 'all' : style);
  }

  toggleDomain(domain: RiftboundDomain): void {
    this.riftboundService.setDomain(this.riftboundService.filterDomain() === domain ? 'all' : domain);
  }

  clearFilters(): void {
    this.riftboundService.setSearch('');
    this.riftboundService.setFilter('all');
    this.riftboundService.setDomain('all');
  }
}
