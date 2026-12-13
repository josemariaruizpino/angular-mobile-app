import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PokemonService } from '../../core/services/pokemon.service';
import { PokemonEnergyType } from '../../core/models/pokemon.model';
import { BackLinkComponent } from '../../shared/components/back-link/back-link.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { FavoriteButtonComponent } from '../../shared/components/favorite-button/favorite-button.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-pokemon',
  standalone: true,
  imports: [RouterLink, BackLinkComponent, IconComponent, FavoriteButtonComponent, TranslatePipe],
  templateUrl: './pokemon.component.html',
  styleUrl: './pokemon.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PokemonComponent {
  readonly pokemonService = inject(PokemonService);

  readonly energyTypes: { id: PokemonEnergyType | 'all'; label: string }[] = [
    { id: 'all', label: 'Todos' },
    { id: 'Dragon', label: 'Dragon' },
    { id: 'Psychic', label: 'Psychic' },
    { id: 'Darkness', label: 'Darkness' },
    { id: 'Fighting', label: 'Fighting' },
    { id: 'Grass', label: 'Grass' },
    { id: 'Colorless', label: 'Colorless' }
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
    this.pokemonService.setSearch(input.value);
  }

  setFilter(type: string): void {
    this.pokemonService.setFilter(type);
  }

  setEnergyType(energy: PokemonEnergyType | 'all'): void {
    this.pokemonService.setEnergyType(energy);
  }
}
