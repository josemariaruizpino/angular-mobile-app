import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { GAMES } from '../../core/data/games';
import { GameId } from '../../core/models/game.model';
import { TranslationKey } from '../../core/data/translations';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-game-select',
  standalone: true,
  imports: [RouterLink, IconComponent, TranslatePipe],
  templateUrl: './game-select.component.html',
  styleUrl: './game-select.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class GameSelectComponent {
  protected readonly games = GAMES;

  protected descKey(id: GameId): TranslationKey {
    return `games.${id}.desc` as TranslationKey;
  }
}
