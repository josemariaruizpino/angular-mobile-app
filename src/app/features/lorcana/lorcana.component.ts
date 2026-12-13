import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LorcanaService } from '../../core/services/lorcana.service';
import { LorcanaInk } from '../../core/models/lorcana.model';
import { BackLinkComponent } from '../../shared/components/back-link/back-link.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { FavoriteButtonComponent } from '../../shared/components/favorite-button/favorite-button.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-lorcana',
  standalone: true,
  imports: [RouterLink, BackLinkComponent, IconComponent, FavoriteButtonComponent, TranslatePipe],
  templateUrl: './lorcana.component.html',
  styleUrl: './lorcana.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LorcanaComponent {
  readonly lorcanaService = inject(LorcanaService);

  readonly inks: { id: LorcanaInk | 'all'; label: string }[] = [
    { id: 'all', label: 'Todas' },
    { id: 'Amber', label: 'Amber' },
    { id: 'Amethyst', label: 'Amethyst' },
    { id: 'Emerald', label: 'Emerald' },
    { id: 'Ruby', label: 'Ruby' },
    { id: 'Sapphire', label: 'Sapphire' },
    { id: 'Steel', label: 'Steel' }
  ];

  readonly filters = [
    { id: 'all', label: 'Todos' },
    { id: 'aggro', label: 'Aggro' },
    { id: 'tempo', label: 'Tempo' },
    { id: 'midrange', label: 'Midrange' },
    { id: 'control', label: 'Control' },
    { id: 'combo', label: 'Combo' }
  ];

  onSearch(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.lorcanaService.setSearch(input.value);
  }

  setFilter(type: string): void {
    this.lorcanaService.setFilter(type);
  }

  setInk(ink: LorcanaInk | 'all'): void {
    this.lorcanaService.setInk(ink);
  }
}
