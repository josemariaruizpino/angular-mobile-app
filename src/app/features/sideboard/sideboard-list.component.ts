import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SideboardService } from '../../core/services/sideboard.service';
import { MAGIC_FORMATS, getMagicFormatLabel } from '../../core/data/magic-formats';
import { MagicFormat } from '../../core/models/sideboard.model';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { BackLinkComponent } from '../../shared/components/back-link/back-link.component';
import { FavoriteButtonComponent } from '../../shared/components/favorite-button/favorite-button.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-sideboard-list',
  standalone: true,
  imports: [RouterLink, IconComponent, BackLinkComponent, FavoriteButtonComponent, TranslatePipe],
  templateUrl: './sideboard-list.component.html',
  styleUrl: './sideboard-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SideboardListComponent {
  readonly sideboardService = inject(SideboardService);

  readonly formats = MAGIC_FORMATS;

  readonly filters = [
    { id: 'all', label: 'Todos' },
    { id: 'Aggro', label: 'Aggro' },
    { id: 'Control', label: 'Control' },
    { id: 'Midrange', label: 'Midrange' },
    { id: 'Combo', label: 'Combo' },
    { id: 'Ramp', label: 'Ramp' }
  ];

  onSearch(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.sideboardService.setSearch(input.value);
  }

  setFilter(filterId: string): void {
    this.sideboardService.setFilter(filterId);
  }

  setFormat(format: MagicFormat): void {
    this.sideboardService.setFormat(format);
  }

  get currentFormatLabel(): string {
    return getMagicFormatLabel(this.sideboardService.selectedFormat());
  }
}
