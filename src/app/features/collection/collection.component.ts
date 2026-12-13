import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import RIFTBOUND_CATALOG_RAW from '../../core/data/riftbound-catalog.json';
import {
  OwnershipFilter,
  RiftboundCatalogCard
} from '../../core/models/collection.model';
import { AuthService } from '../../core/services/auth.service';
import { CollectionService } from '../../core/services/collection.service';
import { TranslationKey } from '../../core/data/translations';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

const RIFTBOUND_CATALOG = RIFTBOUND_CATALOG_RAW as unknown as readonly RiftboundCatalogCard[];
const PAGE_SIZE = 48;

export interface SetSummary {
  readonly name: string;
  readonly total: number;
  readonly owned: number;
}

@Component({
  selector: 'app-collection',
  standalone: true,
  imports: [RouterLink, IconComponent, TranslatePipe],
  templateUrl: './collection.component.html',
  styleUrl: './collection.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CollectionComponent {
  readonly collectionService = inject(CollectionService);
  readonly authService = inject(AuthService);

  readonly catalog = RIFTBOUND_CATALOG;
  readonly domains = ['all', 'Fury', 'Calm', 'Mind', 'Body', 'Chaos', 'Order'] as const;
  readonly ownershipFilters: readonly { id: OwnershipFilter; labelKey: TranslationKey }[] = [
    { id: 'all', labelKey: 'collection.filter.all' },
    { id: 'owned', labelKey: 'collection.filter.owned' },
    { id: 'missing', labelKey: 'collection.filter.missing' },
    { id: 'foil', labelKey: 'collection.filter.foil' }
  ];

  readonly selectedSet = signal<string>('all');
  readonly selectedDomain = signal<string>('all');
  readonly selectedRarity = signal<string>('all');
  readonly selectedType = signal<string>('all');
  readonly ownershipFilter = signal<OwnershipFilter>('all');
  readonly searchQuery = signal<string>('');
  readonly visibleLimit = signal<number>(PAGE_SIZE);
  readonly previewCard = signal<RiftboundCatalogCard | null>(null);

  readonly rarities = computed<string[]>(() => {
    const set = new Set<string>();
    for (const c of this.catalog) set.add(c.rarity);
    return Array.from(set).sort();
  });

  readonly cardTypes = computed<string[]>(() => {
    const set = new Set<string>();
    for (const c of this.catalog) set.add(c.type);
    return Array.from(set).sort();
  });

  readonly setSummaries = computed<SetSummary[]>(() => {
    const ownedMap = this.collectionService.cards();
    const bySet = new Map<string, { total: number; owned: number }>();

    for (const card of this.catalog) {
      const current = bySet.get(card.set) ?? { total: 0, owned: 0 };
      current.total += 1;
      if (ownedMap[card.id]) {
        current.owned += 1;
      }
      bySet.set(card.set, current);
    }

    return Array.from(bySet.entries())
      .map(([name, stats]) => ({ name, ...stats }))
      .sort((a, b) => b.total - a.total);
  });

  /** Progreso de completado del set seleccionado (o colección completa) */
  readonly activeScopeStats = computed(() => {
    const ownedMap = this.collectionService.cards();
    const setFilter = this.selectedSet();
    let total = 0;
    let owned = 0;

    for (const card of this.catalog) {
      if (setFilter !== 'all' && card.set !== setFilter) continue;
      total += 1;
      if (ownedMap[card.id]) owned += 1;
    }

    const pct = total > 0 ? Math.round((owned / total) * 1000) / 10 : 0;
    return { total, owned, pct };
  });

  readonly estimatedValueEur = computed(() =>
    this.collectionService.computeEstimatedValueEur(this.catalog)
  );

  readonly filteredCards = computed<RiftboundCatalogCard[]>(() => {
    const ownedMap = this.collectionService.cards();
    const setFilter = this.selectedSet();
    const domainFilter = this.selectedDomain();
    const rarityFilter = this.selectedRarity();
    const typeFilter = this.selectedType();
    const ownFilter = this.ownershipFilter();
    const query = this.searchQuery().trim().toLowerCase();

    return this.catalog.filter((card) => {
      if (setFilter !== 'all' && card.set !== setFilter) return false;
      if (domainFilter !== 'all' && !card.domains.includes(domainFilter)) return false;
      if (rarityFilter !== 'all' && card.rarity !== rarityFilter) return false;
      if (typeFilter !== 'all' && card.type !== typeFilter) return false;

      const own = ownedMap[card.id];
      const totalOwned = own ? own.normal + own.foil : 0;
      if (ownFilter === 'owned' && totalOwned === 0) return false;
      if (ownFilter === 'missing' && totalOwned > 0) return false;
      if (ownFilter === 'foil' && (!own || own.foil === 0)) return false;

      if (query) {
        const matches =
          card.name.toLowerCase().includes(query) ||
          card.id.toLowerCase().includes(query) ||
          card.set.toLowerCase().includes(query);
        if (!matches) return false;
      }

      return true;
    });
  });

  readonly visibleCards = computed<RiftboundCatalogCard[]>(() =>
    this.filteredCards().slice(0, this.visibleLimit())
  );

  readonly hasMore = computed(() => this.filteredCards().length > this.visibleLimit());

  setSetFilter(setName: string): void {
    this.selectedSet.set(setName);
    this.visibleLimit.set(PAGE_SIZE);
  }

  setDomainFilter(domain: string): void {
    this.selectedDomain.set(domain);
    this.visibleLimit.set(PAGE_SIZE);
  }

  setOwnershipFilter(filter: OwnershipFilter): void {
    this.ownershipFilter.set(filter);
    this.visibleLimit.set(PAGE_SIZE);
  }

  onRarityChange(event: Event): void {
    this.selectedRarity.set((event.target as HTMLSelectElement).value);
    this.visibleLimit.set(PAGE_SIZE);
  }

  onTypeChange(event: Event): void {
    this.selectedType.set((event.target as HTMLSelectElement).value);
    this.visibleLimit.set(PAGE_SIZE);
  }

  onSearch(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement).value);
    this.visibleLimit.set(PAGE_SIZE);
  }

  loadMore(): void {
    this.visibleLimit.update((n) => n + PAGE_SIZE);
  }

  resetFilters(): void {
    this.selectedSet.set('all');
    this.selectedDomain.set('all');
    this.selectedRarity.set('all');
    this.selectedType.set('all');
    this.ownershipFilter.set('all');
    this.searchQuery.set('');
    this.visibleLimit.set(PAGE_SIZE);
  }

  openPreview(card: RiftboundCatalogCard): void {
    this.previewCard.set(card);
  }

  closePreview(): void {
    this.previewCard.set(null);
  }

  onExportCsv(): void {
    const csv = this.collectionService.exportCsv(this.catalog);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'riftbound-collection.csv';
    a.click();
    URL.revokeObjectURL(url);
  }
}
