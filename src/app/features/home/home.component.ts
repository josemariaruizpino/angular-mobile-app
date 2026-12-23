import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { GAMES } from '../../core/data/games';
import { Game, GameId } from '../../core/models/game.model';
import { AuthService } from '../../core/services/auth.service';
import { SelectedGamesService } from '../../core/services/selected-games.service';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

/** Portada web principal: presenta las funciones de la app y da acceso directo a los juegos. */
@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink, TranslatePipe],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class HomeComponent {
  protected readonly authService = inject(AuthService);
  private readonly selectedGamesService = inject(SelectedGamesService);
  private readonly router = inject(Router);

  protected readonly games = this.selectedGamesService.selectedGames;
  protected readonly allGames = GAMES;
  protected readonly pending = signal<Game | null>(null);

  protected readonly firstGamePath = computed(() => this.games()[0]?.path ?? '/games');

  protected readonly heroCards = [
    { game: 1, url: 'https://static.dotgg.gg/riftbound/cards/OGN-076.webp' },
    {
      game: 3,
      url: 'https://api.lorcana.ravensburger.com/images/en/set10/23_a41c6f05dcf3ec6424b3b0fd1eba13b9aba199d1.jpg'
    },
    {
      game: 0,
      url: 'https://cards.scryfall.io/normal/front/6/4/64a5d494-efa1-446b-bebe-2ad36e154376.jpg'
    },
    { game: 2, url: 'https://static.dotgg.gg/cyberpunk/cards/wnc-003.webp' },
    {
      game: 4,
      url: 'https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/TWM/TWM_130_R_EN_SM.png'
    }
  ] as const;

  protected readonly art = {
    jhin: 'https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/8da724a842cf61cb24c3c02dd99adc93a9222e06-744x1039.png?accountingTag=RB&w=372&fm=webp&q=80',
    ekko: 'https://static.dotgg.gg/riftbound/cards/RAD-021.webp',
    ragavan:
      'https://cards.scryfall.io/normal/front/a/9/a9738cda-adb1-47fb-9f4c-ecd930228c4d.jpg',
    judy: 'https://static.dotgg.gg/cyberpunk/cards/wnc-108.webp',
    maleficent:
      'https://api.lorcana.ravensburger.com/images/en/set1/113_e2ea8e26356754aeef92582612bc084e642f91b1.jpg'
  } as const;

  protected readonly binder = [
    'https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/075f83adf06b41c42c78addd11cfc73fbdb8aabb-744x1039.png?accountingTag=RB&w=372&fm=webp&q=80',
    'https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/TEF/TEF_123_R_EN_SM.png',
    'https://api.lorcana.ravensburger.com/images/en/set10/17_9a23d1c5002322039b67dfd18cba571473332bf9.jpg',
    'https://static.dotgg.gg/cyberpunk/cards/wnc-048.webp',
    'https://cards.scryfall.io/normal/front/4/a/4a1f905f-1d55-4d02-9d24-e58070793d3f.jpg'
  ] as const;

  protected readonly metaSample = [
    { name: 'Mono Red Madness', share: 12.6 },
    { name: 'Blue Terror', share: 8.1 },
    { name: 'Flicker Tron', share: 7.1 }
  ] as const;

  protected isAdded(id: GameId): boolean {
    const ids = this.selectedGamesService.selectedIds();
    return ids.length === 0 || ids.includes(id);
  }

  protected openGame(game: Game): void {
    if (this.isAdded(game.id)) {
      void this.router.navigateByUrl(game.path);
    } else {
      this.pending.set(this.pending()?.id === game.id ? null : game);
    }
  }

  protected addAndOpen(game: Game): void {
    this.selectedGamesService.confirmSelection([...this.selectedGamesService.selectedIds(), game.id]);
    this.pending.set(null);
    void this.router.navigateByUrl(game.path);
  }

  protected continueAsGuest(): void {
    void this.router.navigate(['/games'], { queryParams: { step: 'first' } });
  }
}
