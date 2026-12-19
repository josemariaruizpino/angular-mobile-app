import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { GAMES } from '../../core/data/games';
import { TranslationKey } from '../../core/data/translations';
import { GameId } from '../../core/models/game.model';
import { SelectedGamesService } from '../../core/services/selected-games.service';
import { ToastService } from '../../core/services/toast.service';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-game-select',
  standalone: true,
  imports: [IconComponent, TranslatePipe],
  templateUrl: './game-select.component.html',
  styleUrl: './game-select.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class GameSelectComponent {
  private readonly selectedGamesService = inject(SelectedGamesService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly games = GAMES;
  protected readonly draftIds = signal<GameId[]>([...this.selectedGamesService.selectedIds()]);

  protected readonly selectedCount = computed(() => this.draftIds().length);
  protected readonly canContinue = computed(() => this.draftIds().length > 0);
  protected readonly allSelected = computed(() => this.draftIds().length === GAMES.length);

  constructor() {
    // Si las preferencias del perfil llegan desde Firestore tras montar, sincronizamos si el borrador sigue vacío
    effect(() => {
      const saved = this.selectedGamesService.selectedIds();
      if (saved.length > 0 && this.draftIds().length === 0) {
        this.draftIds.set([...saved]);
      }
    });
  }

  protected descKey(id: GameId): TranslationKey {
    return `games.${id}.desc` as TranslationKey;
  }

  protected isDraftSelected(id: GameId): boolean {
    return this.draftIds().includes(id);
  }

  protected toggleGame(id: GameId): void {
    this.draftIds.update((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    );
  }

  protected toggleAll(): void {
    this.draftIds.set(this.allSelected() ? [] : GAMES.map((game) => game.id));
  }

  /** Paso 2: con 2 o más juegos, se elige con cuál empezar. */
  protected readonly step = signal<'pick' | 'first'>('pick');
  protected readonly firstId = signal<GameId | null>(null);
  protected readonly draftGames = computed(() => GAMES.filter((g) => this.draftIds().includes(g.id)));
  protected readonly firstGame = computed(() => GAMES.find((g) => g.id === this.firstId()) ?? null);

  protected async onContinue(): Promise<void> {
    const ids = this.draftIds();
    if (ids.length === 0) {
      this.toastService.show('games.mustSelectToast', 'warning');
      return;
    }
    this.toastService.dismiss();
    if (ids.length === 1) {
      await this.finish(ids);
      return;
    }
    const current = this.selectedGamesService.selectedIds()[0];
    this.firstId.set(ids.includes(current) ? current : this.draftGames()[0].id);
    this.step.set('first');
  }

  protected async onStart(): Promise<void> {
    const first = this.firstId();
    if (!first) return;
    const ordered = [first, ...this.draftGames().map((g) => g.id).filter((id) => id !== first)];
    await this.finish(ordered);
  }

  private async finish(ids: GameId[]): Promise<void> {
    this.selectedGamesService.confirmSelection(ids);
    await this.router.navigate([this.selectedGamesService.defaultRoute()], { replaceUrl: true });
  }
}
