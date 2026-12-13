import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslationKey } from '../../core/data/translations';
import { GameId } from '../../core/models/game.model';
import { SelectedGamesService } from '../../core/services/selected-games.service';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-my-games',
  standalone: true,
  imports: [RouterLink, IconComponent, TranslatePipe],
  template: `
    <div class="my-games">
      <header class="my-games__head">
        <div class="my-games__head-row">
          <div>
            <h1 class="my-games__title">{{ 'myGames.title' | t }}</h1>
            <p class="my-games__lede">{{ 'myGames.lede' | t }}</p>
          </div>
          <a routerLink="/games" class="edit-games-btn touch-target">
            <app-icon name="plus" [size]="16" />
            <span>{{ 'games.customize' | t }}</span>
          </a>
        </div>
      </header>

      <nav class="my-games__list" [attr.aria-label]="'myGames.title' | t">
        @for (game of selectedGames(); track game.id) {
          <a
            [class]="'game-card game-card--' + game.id"
            [routerLink]="game.path"
            [attr.aria-label]="'games.goTo' | t:{ name: game.name }"
          >
            <span class="game-card__logo">
              <img [src]="game.logo" [alt]="game.name" />
            </span>
            <span class="game-card__footer">
              <span class="game-card__text">
                <span class="game-card__tagline">
                  {{ game.tagline }}
                  @if (game.comingSoon) {
                    <span class="game-card__badge">{{ 'games.comingSoon' | t }}</span>
                  }
                </span>
                <span class="game-card__description">{{ descKey(game.id) | t }}</span>
              </span>
              <app-icon name="chevron-right" [size]="22" class="game-card__arrow" />
            </span>
          </a>
        }
      </nav>
    </div>
  `,
  styles: `
    .my-games {
      width: 100%;
      max-width: 880px;
      margin: 0 auto;
      padding: 1.25rem 1rem calc(2rem + var(--safe-bottom));
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
      @media (min-width: 768px) { padding-top: 2rem; gap: 1.5rem; }
    }

    .my-games__head { padding-bottom: 0.875rem; border-bottom: 1px solid var(--border-subtle); }
    .my-games__head-row { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 0.875rem; }
    .my-games__title { font-size: 2.15rem; font-weight: 800; line-height: 1.15; color: var(--text-primary); @media (min-width: 768px) { font-size: 3rem; } }
    .my-games__lede { margin-top: 0.4rem; font-size: 1rem; color: var(--text-secondary); }

    .edit-games-btn {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      padding: 0.45rem 0.85rem;
      border: 1.5px solid var(--border-hover);
      border-radius: var(--radius-sm);
      background: var(--surface-card);
      color: var(--text-primary);
      font-family: var(--font-display);
      font-size: 0.9rem;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      text-decoration: none;
      &:hover { border-color: var(--accent); color: var(--accent); }
    }

    .my-games__list {
      display: grid;
      grid-template-columns: 1fr;
      gap: 0.875rem;
      @media (min-width: 768px) { grid-template-columns: 1fr 1fr; gap: 1.25rem; }
    }

    .game-card {
      display: flex;
      flex-direction: column;
      background: var(--surface-card);
      color: var(--text-primary);
      border: 1px solid var(--border-subtle);
      border-top: 6px solid var(--game-color);
      border-radius: var(--radius-md);
      text-decoration: none;
      transition: transform 0.12s var(--ease-out);
      &:hover { transform: translate(-2px, -2px); .game-card__arrow { transform: translateX(3px); } }
      &:active { transform: translateY(1px); }
    }

    .game-card--magic { --game-color: var(--fmt-pauper); }
    .game-card--riftbound { --game-color: var(--fmt-modern); }
    .game-card--cyberpunk { --game-color: #eab308; .game-card__logo { background: #111216; } }
    .game-card--lorcana { --game-color: #7c3aed; .game-card__logo { background: #14192e; } }
    .game-card--pokemon { --game-color: #dc2626; }

    .game-card__logo {
      flex: none;
      display: flex;
      align-items: center;
      justify-content: center;
      height: 8.5rem;
      padding: 0.875rem 1.5rem;
      background: #f4f5f2;
      border-bottom: 1px solid var(--border-subtle);
      @media (min-width: 768px) { height: 10rem; }
      img { height: 100%; width: auto; max-width: 100%; object-fit: contain; }
    }

    .game-card__footer { flex: 1; display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 0.875rem 1rem; }
    .game-card__text { display: flex; flex-direction: column; gap: 0.25rem; }
    .game-card__tagline { display: flex; align-items: center; flex-wrap: wrap; gap: 0.5rem; font-family: var(--font-display); font-size: 1rem; font-weight: 700; }
    .game-card__badge { padding: 0.0625rem 0.4375rem; background: var(--surface-subtle); font-size: 0.8125rem; }
    .game-card__description { font-size: 0.875rem; line-height: 1.35; color: var(--text-secondary); }
    .game-card__arrow { flex-shrink: 0; transition: transform 0.12s var(--ease-out); }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MyGamesComponent {
  private readonly selectedGamesService = inject(SelectedGamesService);
  protected readonly selectedGames = this.selectedGamesService.selectedGames;

  protected descKey(id: GameId): TranslationKey {
    return `games.${id}.desc` as TranslationKey;
  }
}
