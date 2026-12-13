import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RiftboundService } from '../../core/services/riftbound.service';
import { RiftboundDomain } from '../../core/models/riftbound.model';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { BackLinkComponent } from '../../shared/components/back-link/back-link.component';
import { FavoriteButtonComponent } from '../../shared/components/favorite-button/favorite-button.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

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

  readonly domains: readonly { id: RiftboundDomain | 'all'; label: string }[] = [
    { id: 'all', label: 'Todos' },
    { id: 'Calm', label: 'Calm' },
    { id: 'Chaos', label: 'Chaos' },
    { id: 'Fury', label: 'Fury' },
    { id: 'Mind', label: 'Mind' },
    { id: 'Order', label: 'Order' },
    { id: 'Body', label: 'Body' }
  ];

  readonly filters = [
    { id: 'all', label: 'Todos' },
    { id: 'Aggro', label: 'Aggro' },
    { id: 'Tempo', label: 'Tempo' },
    { id: 'Midrange', label: 'Midrange' },
    { id: 'Control', label: 'Control' },
    { id: 'Combo', label: 'Combo' }
  ];

  onSearch(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.riftboundService.setSearch(input.value);
  }

  setFilter(filterId: string): void {
    this.riftboundService.setFilter(filterId);
  }

  setDomain(domain: RiftboundDomain | 'all'): void {
    this.riftboundService.setDomain(domain);
  }
}
