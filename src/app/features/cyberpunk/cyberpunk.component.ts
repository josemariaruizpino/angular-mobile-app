import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CyberpunkService } from '../../core/services/cyberpunk.service';
import { CyberpunkColor } from '../../core/models/cyberpunk.model';
import { BackLinkComponent } from '../../shared/components/back-link/back-link.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { FavoriteButtonComponent } from '../../shared/components/favorite-button/favorite-button.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-cyberpunk',
  standalone: true,
  imports: [RouterLink, BackLinkComponent, IconComponent, FavoriteButtonComponent, TranslatePipe],
  templateUrl: './cyberpunk.component.html',
  styleUrl: './cyberpunk.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CyberpunkComponent {
  readonly cyberpunkService = inject(CyberpunkService);

  readonly colors: { id: CyberpunkColor | 'all'; label: string }[] = [
    { id: 'all', label: 'Todos' },
    { id: 'Red', label: 'Red' },
    { id: 'Blue', label: 'Blue' },
    { id: 'Green', label: 'Green' },
    { id: 'Yellow', label: 'Yellow' }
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
    this.cyberpunkService.setSearch(input.value);
  }

  setFilter(type: string): void {
    this.cyberpunkService.setFilter(type);
  }

  setColor(color: CyberpunkColor | 'all'): void {
    this.cyberpunkService.setColor(color);
  }
}
