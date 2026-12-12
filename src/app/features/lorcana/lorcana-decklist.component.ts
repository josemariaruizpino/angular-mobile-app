import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { LorcanaCardEntry, LorcanaDecklist } from '../../core/models/lorcana.model';
import { LorcanaCardImage, LorcanaCardImagesService } from '../../core/services/lorcana-card-images.service';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { LorcanaCardHoverDirective } from './lorcana-card-hover.directive';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

interface VisualCardEntry {
  name: string;
  quantity: number;
  tag?: string;
  inkable?: boolean;
  image?: LorcanaCardImage;
}

@Component({
  selector: 'app-lorcana-decklist',
  standalone: true,
  imports: [IconComponent, LorcanaCardHoverDirective, TranslatePipe],
  template: `
    <section class="decklist-section">
      <div class="decklist-head">
        <h2 class="sub-title">{{ 'riftbound.decklistTitle' | t:{ name: deckTitle() } }}</h2>
        <p class="section-subtext">
          Total ({{ totalCount() }}) · {{ 'lorcana.groupCharacters' | t }} ({{ sumCards(decklist().characters) }}) · {{ 'lorcana.groupActions' | t }} ({{ sumCards(decklist().actions) }}) · Items ({{ sumCards(decklist().items) }}) · Uninkables ({{ decklist().uninkableCount }})
        </p>
        @if (eventBadge(); as ev) {
          <p class="decklist-event-badge">
            <app-icon name="trophy" [size]="14" />
            <span>{{ ev }}</span>
          </p>
        }
      </div>

      <div class="decklist-toolbar">
        <div class="view-mode-switch" role="group" aria-label="Cambiar modo de visualización">
          <button
            type="button"
            class="mode-btn touch-target"
            [class.active]="viewMode() === 'visual'"
            (click)="setViewMode('visual')"
            [attr.aria-pressed]="viewMode() === 'visual'"
          >
            <app-icon name="grid" [size]="16" />
            <span>{{ 'common.visualMode' | t }}</span>
          </button>
          <button
            type="button"
            class="mode-btn touch-target"
            [class.active]="viewMode() === 'list'"
            (click)="setViewMode('list')"
            [attr.aria-pressed]="viewMode() === 'list'"
          >
            <app-icon name="list" [size]="16" />
            <span>{{ 'common.listMode' | t }}</span>
          </button>
        </div>

        <div class="decklist-actions">
          <button type="button" class="copy-list-btn touch-target" (click)="copyDecklist()">
            <app-icon [name]="copiedList() ? 'check' : 'sparkles'" [size]="16" />
            <span>{{ (copiedList() ? 'common.listCopied' : 'common.copyList') | t }}</span>
          </button>
          @if (decklistUrl(); as url) {
            <a [href]="url" target="_blank" rel="noopener noreferrer" class="source-btn touch-target">
              {{ decklistSource() || 'Lorcana.gg' }} ↗
            </a>
          }
        </div>
      </div>

      @if (viewMode() === 'visual') {
        <div class="visual-board">
          <div class="visual-section">
            <div class="visual-section-head">
              <span class="group-title">{{ 'lorcana.groupCharacters' | t }}</span>
              <span class="group-count tabular-nums">{{ sumCards(decklist().characters) }}</span>
            </div>
            <div class="visual-grid">
              @for (card of characterVisualCards(); track card.name) {
                <button
                  type="button"
                  class="visual-card-tile"
                  (click)="openCard(card.name)"
                  [attr.aria-label]="'Ampliar ' + card.name"
                >
                  <span class="qty-badge tabular-nums">{{ card.quantity }}×</span>
                  @if (card.inkable === false) {
                    <span class="tile-tag">Unink</span>
                  }
                  @if (card.image; as img) {
                    <img [src]="img.url" [alt]="card.name" loading="lazy" class="tile-img" />
                  } @else {
                    <div class="tile-fallback"><span class="fallback-name">{{ card.name }}</span></div>
                  }
                </button>
              }
            </div>
          </div>

          @if (nonCharacterVisualCards().length > 0) {
            <div class="visual-section">
              <div class="visual-section-head visual-section-head--accent">
                <span class="group-title">{{ 'lorcana.groupNonChar' | t }}</span>
                <span class="group-count tabular-nums">{{ totalCount() - sumCards(decklist().characters) }}</span>
              </div>
              <div class="visual-grid">
                @for (card of nonCharacterVisualCards(); track card.name + (card.tag || '')) {
                  <button
                    type="button"
                    class="visual-card-tile"
                    [class.is-landscape]="card.image?.orientation === 'landscape'"
                    (click)="openCard(card.name)"
                    [attr.aria-label]="'Ampliar ' + card.name"
                  >
                    <span class="qty-badge tabular-nums">{{ card.quantity }}×</span>
                    @if (card.inkable === false) {
                      <span class="tile-tag">Unink</span>
                    }
                    @if (card.image; as img) {
                      <img [src]="img.url" [alt]="card.name" loading="lazy" class="tile-img" />
                    } @else {
                      <div class="tile-fallback">
                        <span class="fallback-type">{{ card.tag }}</span>
                        <span class="fallback-name">{{ card.name }}</span>
                      </div>
                    }
                  </button>
                }
              </div>
            </div>
          }
        </div>
      } @else {
        <div class="decklist-grid">
          <div class="decklist-col">
            @if (decklist().characters.length > 0) {
              <div class="decklist-card">
                <div class="decklist-group-head">
                  <span class="group-title">{{ 'lorcana.groupCharacters' | t }}</span>
                  <span class="group-count tabular-nums">{{ sumCards(decklist().characters) }}</span>
                </div>
                <ul class="decklist-items">
                  @for (card of decklist().characters; track card.name) {
                    <li class="decklist-item" [appLorcanaCardHover]="card.name">
                      <span class="card-qty tabular-nums">{{ card.quantity }}x</span>
                      <span class="card-label">{{ card.name }}</span>
                      @if (card.inkable === false) {
                        <span class="card-role-tag">Unink</span>
                      }
                    </li>
                  }
                </ul>
              </div>
            }
          </div>

          <div class="decklist-col">
            @if (decklist().actions.length > 0) {
              <div class="decklist-card">
                <div class="decklist-group-head">
                  <span class="group-title">{{ 'lorcana.groupActions' | t }}</span>
                  <span class="group-count tabular-nums">{{ sumCards(decklist().actions) }}</span>
                </div>
                <ul class="decklist-items">
                  @for (card of decklist().actions; track card.name) {
                    <li class="decklist-item" [appLorcanaCardHover]="card.name">
                      <span class="card-qty tabular-nums">{{ card.quantity }}x</span>
                      <span class="card-label">{{ card.name }}</span>
                      @if (card.inkable === false) {
                        <span class="card-role-tag">Unink</span>
                      }
                    </li>
                  }
                </ul>
              </div>
            }

            @if (decklist().items.length > 0) {
              <div class="decklist-card">
                <div class="decklist-group-head">
                  <span class="group-title">Items</span>
                  <span class="group-count tabular-nums">{{ sumCards(decklist().items) }}</span>
                </div>
                <ul class="decklist-items">
                  @for (card of decklist().items; track card.name) {
                    <li class="decklist-item" [appLorcanaCardHover]="card.name">
                      <span class="card-qty tabular-nums">{{ card.quantity }}x</span>
                      <span class="card-label">{{ card.name }}</span>
                      @if (card.inkable === false) {
                        <span class="card-role-tag">Unink</span>
                      }
                    </li>
                  }
                </ul>
              </div>
            }

            @if (decklist().locations.length > 0) {
              <div class="decklist-card">
                <div class="decklist-group-head decklist-group-head--accent">
                  <span class="group-title">Locations</span>
                  <span class="group-count tabular-nums">{{ sumCards(decklist().locations) }}</span>
                </div>
                <ul class="decklist-items">
                  @for (card of decklist().locations; track card.name) {
                    <li class="decklist-item" [appLorcanaCardHover]="card.name">
                      <span class="card-qty tabular-nums">{{ card.quantity }}x</span>
                      <span class="card-label">{{ card.name }}</span>
                      @if (card.inkable === false) {
                        <span class="card-role-tag">Unink</span>
                      }
                    </li>
                  }
                </ul>
              </div>
            }
          </div>
        </div>
      }
    </section>
  `,
  styles: `
    .decklist-section { display: grid; gap: 1rem; }
    .sub-title { font-size: 1.75rem; font-weight: 800; }
    .section-subtext { color: var(--text-secondary); max-width: 68ch; }
    .decklist-event-badge {
      display: inline-flex; align-items: center; gap: 0.375rem; margin-top: 0.375rem;
      padding: 0.25rem 0.625rem; background: var(--surface-card); border: 1.5px solid var(--text-primary);
      font-size: 0.875rem; font-weight: 600; color: var(--text-primary);
    }
    .decklist-toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.625rem; }
    .view-mode-switch { display: inline-flex; border: 2px solid var(--text-primary); background: var(--surface-card); }
    .mode-btn {
      gap: 0.375rem; padding: 0 0.875rem; font-family: var(--font-display); font-size: 1.0625rem;
      font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: var(--text-primary);
      & + .mode-btn { border-left: 2px solid var(--text-primary); }
      &:hover { background: var(--surface-hover); }
      &.active { background: var(--accent); color: var(--accent-contrast); }
    }
    .decklist-actions { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .copy-list-btn, .source-btn {
      gap: 0.375rem; padding: 0 0.875rem; font-family: var(--font-display); font-size: 1.0625rem;
      font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; border: 2px solid var(--text-primary);
    }
    .copy-list-btn {
      background: var(--text-primary); color: var(--bg-app);
      &:hover { background: var(--accent); border-color: var(--accent); color: var(--accent-contrast); }
    }
    .source-btn { background: var(--surface-card); color: var(--text-primary); &:hover { background: var(--surface-hover); } }
    .visual-board { display: grid; gap: 1rem; padding: 0.875rem; background: var(--surface-subtle); border: 3px solid var(--text-primary); }
    .visual-section { display: grid; gap: 0.625rem; }
    .visual-section-head {
      display: flex; align-items: center; justify-content: space-between; padding: 0.4rem 0.75rem;
      background: var(--text-primary); color: var(--bg-app);
      &.visual-section-head--accent { background: var(--accent); color: var(--accent-contrast); }
    }
    .visual-grid {
      display: grid; grid-template-columns: repeat(auto-fill, minmax(108px, 1fr)); gap: 0.5rem; align-items: start;
      @media (min-width: 720px) { grid-template-columns: repeat(auto-fill, minmax(136px, 1fr)); gap: 0.625rem; }
    }
    .visual-card-tile {
      position: relative; display: block; width: 100%; aspect-ratio: 744 / 1039;
      background: var(--surface-card); border: 2px solid var(--text-primary); overflow: hidden;
      transition: transform 0.14s var(--ease-out), box-shadow 0.14s ease;
      &:hover { transform: translateY(-3px); box-shadow: 0 6px 14px -4px rgba(0, 0, 0, 0.45); z-index: 2; }
      &.is-landscape { grid-column: span 2; aspect-ratio: 1039 / 744; }
    }
    .tile-img { display: block; width: 100%; height: 100%; object-fit: cover; }
    .qty-badge {
      position: absolute; top: 4px; right: 4px; z-index: 2; padding: 0.1rem 0.4rem;
      background: var(--accent); color: var(--accent-contrast); border: 1.5px solid var(--text-primary);
      font-family: var(--font-display); font-size: 1rem; font-weight: 800; line-height: 1.2;
    }
    .tile-tag {
      position: absolute; bottom: 4px; left: 4px; z-index: 2; padding: 0.05rem 0.35rem;
      background: var(--text-primary); color: var(--bg-app); font-family: var(--font-display);
      font-size: 0.72rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase;
    }
    .tile-fallback {
      width: 100%; height: 100%; padding: 0.75rem 0.5rem; display: flex; flex-direction: column;
      align-items: center; justify-content: center; gap: 0.25rem; text-align: center;
      background: linear-gradient(160deg, var(--surface-card) 0%, var(--surface-hover) 100%);
    }
    .fallback-type { font-family: var(--font-display); font-size: 0.75rem; font-weight: 700; text-transform: uppercase; color: var(--accent); }
    .fallback-name { font-family: var(--font-display); font-size: 1rem; font-weight: 800; line-height: 1.1; text-transform: uppercase; color: var(--text-primary); }
    .decklist-grid {
      display: grid; grid-template-columns: 1fr; gap: 1rem; align-items: start;
      @media (min-width: 720px) { grid-template-columns: 1.25fr 1fr; }
    }
    .decklist-col { display: grid; gap: 0.875rem; }
    .decklist-card { background: var(--surface-card); border: 2px solid var(--text-primary); }
    .decklist-group-head {
      display: flex; align-items: center; justify-content: space-between; padding: 0.5rem 0.875rem;
      background: var(--text-primary); color: var(--bg-app);
      &.decklist-group-head--accent { background: var(--accent); color: var(--accent-contrast); }
    }
    .group-title { font-family: var(--font-display); font-size: 1.1875rem; font-weight: 800; letter-spacing: 0.07em; text-transform: uppercase; }
    .group-count {
      min-width: 1.75rem; padding: 0 0.375rem; background: var(--bg-app); color: var(--text-primary);
      font-family: var(--font-display); font-size: 1rem; font-weight: 800; text-align: center; line-height: 1.4;
    }
    .decklist-items { list-style: none; }
    .decklist-item {
      display: flex; align-items: baseline; gap: 0.625rem; padding: 0.5rem 0.875rem; border-bottom: 1px solid var(--border-subtle);
      &:last-child { border-bottom: 0; }
    }
    .card-qty { min-width: 1.875rem; font-family: var(--font-display); font-size: 1.25rem; font-weight: 800; color: var(--accent); line-height: 1; }
    .card-label { flex: 1; font-size: 0.96875rem; font-weight: 600; color: var(--text-primary); }
    .card-role-tag {
      padding: 0 0.375rem; font-family: var(--font-display); font-size: 0.72rem; font-weight: 700;
      letter-spacing: 0.06em; text-transform: uppercase; border: 1.5px solid var(--border-hover); color: var(--text-secondary);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LorcanaDecklistComponent {
  private readonly cardImages = inject(LorcanaCardImagesService);

  readonly deckTitle = input.required<string>();
  readonly decklist = input.required<LorcanaDecklist>();
  readonly decklistUrl = input<string | undefined>(undefined);
  readonly decklistSource = input<string | undefined>(undefined);
  readonly eventBadge = input<string | undefined>(undefined);

  readonly viewMode = signal<'list' | 'visual'>('list');
  readonly copiedList = signal<boolean>(false);

  readonly totalCount = computed(() => {
    const dl = this.decklist();
    return (
      this.sumCards(dl.characters) +
      this.sumCards(dl.actions) +
      this.sumCards(dl.items) +
      this.sumCards(dl.locations)
    );
  });

  readonly characterVisualCards = computed<VisualCardEntry[]>(() =>
    this.decklist().characters.map((c) => ({
      name: c.name,
      quantity: c.quantity,
      inkable: c.inkable,
      image: this.cardImages.getCardImage(c.name)
    }))
  );

  readonly nonCharacterVisualCards = computed<VisualCardEntry[]>(() => {
    const dl = this.decklist();
    return [
      ...dl.actions.map((c) => ({ name: c.name, quantity: c.quantity, tag: 'Action', inkable: c.inkable, image: this.cardImages.getCardImage(c.name) })),
      ...dl.items.map((c) => ({ name: c.name, quantity: c.quantity, tag: 'Item', inkable: c.inkable, image: this.cardImages.getCardImage(c.name) })),
      ...dl.locations.map((c) => ({ name: c.name, quantity: c.quantity, tag: 'Location', inkable: c.inkable, image: this.cardImages.getCardImage(c.name) }))
    ];
  });

  setViewMode(mode: 'list' | 'visual'): void {
    this.cardImages.clear();
    this.viewMode.set(mode);
  }

  openCard(cardName: string): void {
    this.cardImages.pinPreview(cardName);
  }

  sumCards(cards: LorcanaCardEntry[]): number {
    return cards.reduce((acc, c) => acc + c.quantity, 0);
  }

  copyDecklist(): void {
    const dl = this.decklist();
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;

    const all = [...dl.characters, ...dl.actions, ...dl.items, ...dl.locations];
    const text = all.map((c) => `${c.quantity} ${c.name}`).join('\n');

    navigator.clipboard.writeText(text).then(() => {
      this.copiedList.set(true);
      setTimeout(() => this.copiedList.set(false), 2000);
    });
  }
}
