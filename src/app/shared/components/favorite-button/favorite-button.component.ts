import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { GameId } from '../../../core/models/game.model';
import { FavoritesService } from '../../../core/services/favorites.service';
import { LanguageService } from '../../../core/services/language.service';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-favorite-button',
  standalone: true,
  imports: [IconComponent],
  template: `
    <button
      type="button"
      class="fav-btn"
      [class.is-active]="isFavorite()"
      [class.variant-pill]="variant() === 'pill'"
      [attr.aria-pressed]="isFavorite()"
      [attr.aria-label]="ariaLabel()"
      [title]="ariaLabel()"
      (click)="onToggle($event)"
    >
      <app-icon [name]="isFavorite() ? 'star-filled' : 'star'" [size]="variant() === 'pill' ? 16 : 18" />
      @if (variant() === 'pill') {
        <span class="fav-label">{{ pillLabel() }}</span>
      }
    </button>
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      flex-shrink: 0;
    }

    .fav-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.375rem;
      min-width: 38px;
      min-height: 38px;
      padding: 0.375rem;
      border-radius: var(--radius-sm);
      border: 1px solid transparent;
      background: transparent;
      color: var(--text-muted);
      cursor: pointer;
      transition: color 0.15s ease, background-color 0.15s ease, border-color 0.15s ease, transform 0.12s ease;

      &:hover {
        color: #d99b00;
        background-color: var(--surface-subtle);
        border-color: var(--border-subtle);
      }

      &:active {
        transform: scale(0.92);
      }

      &.is-active {
        color: #d99b00;
      }

      &.variant-pill {
        min-height: 38px;
        padding: 0.375rem 0.75rem;
        border: 1.5px solid var(--border-subtle);
        background-color: var(--surface-card);
        color: var(--text-secondary);
        font-family: var(--font-display);
        font-size: 0.875rem;
        font-weight: 700;
        letter-spacing: 0.05em;
        text-transform: uppercase;

        &:hover {
          border-color: #d99b00;
          color: #d99b00;
        }

        &.is-active {
          border-color: #d99b00;
          background-color: rgba(217, 155, 0, 0.12);
          color: #b77900;
        }
      }
    }

    :host-context([data-theme='dark']) .fav-btn.variant-pill.is-active,
    :host-context(.dark) .fav-btn.variant-pill.is-active {
      color: #f4c430;
      border-color: #f4c430;
    }

    :host-context([data-theme='dark']) .fav-btn.is-active,
    :host-context(.dark) .fav-btn.is-active {
      color: #f4c430;
    }

    .fav-label {
      line-height: 1;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class FavoriteButtonComponent {
  private readonly favoritesService = inject(FavoritesService);
  private readonly languageService = inject(LanguageService);

  readonly game = input.required<GameId>();
  readonly slug = input.required<string>();
  readonly name = input.required<string>();
  readonly subtitle = input<string>('');
  readonly imageUrl = input<string | undefined>(undefined);
  readonly route = input.required<string>();
  readonly variant = input<'icon' | 'pill'>('icon');

  readonly isFavorite = computed(() =>
    this.favoritesService.isFavorite(this.game(), this.slug())
  );

  readonly ariaLabel = computed(() =>
    this.isFavorite()
      ? this.languageService.translate('favorites.removeAria', { name: this.name() })
      : this.languageService.translate('favorites.addAria', { name: this.name() })
  );

  readonly pillLabel = computed(() =>
    this.isFavorite()
      ? this.languageService.translate('favorites.saved')
      : this.languageService.translate('favorites.save')
  );

  onToggle(event: MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();

    this.favoritesService.toggleFavorite({
      game: this.game(),
      slug: this.slug(),
      name: this.name(),
      subtitle: this.subtitle(),
      imageUrl: this.imageUrl(),
      route: this.route()
    });
  }
}
