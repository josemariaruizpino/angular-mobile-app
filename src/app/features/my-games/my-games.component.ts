import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslationKey } from '../../core/data/translations';
import { GameId } from '../../core/models/game.model';
import { SelectedGamesService } from '../../core/services/selected-games.service';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

/** Inicio: los juegos elegidos como lista compacta de accesos. */
@Component({
  selector: 'app-my-games',
  standalone: true,
  imports: [RouterLink, IconComponent, TranslatePipe],
  templateUrl: './my-games.component.html',
  styleUrl: './my-games.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MyGamesComponent {
  private readonly selectedGamesService = inject(SelectedGamesService);
  protected readonly selectedGames = this.selectedGamesService.selectedGames;

  protected descKey(id: GameId): TranslationKey {
    return `games.${id}.desc` as TranslationKey;
  }
}
