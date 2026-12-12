import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { CyberpunkCardEntry, CyberpunkDecklist } from '../../core/models/cyberpunk.model';
import { CyberpunkCardImage, CyberpunkCardImagesService } from '../../core/services/cyberpunk-card-images.service';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { CyberpunkCardHoverDirective } from './cyberpunk-card-hover.directive';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

interface VisualCardEntry {
  name: string;
  quantity: number;
  tag?: string;
  image?: CyberpunkCardImage;
}

@Component({
  selector: 'app-cyberpunk-decklist',
  standalone: true,
  imports: [IconComponent, CyberpunkCardHoverDirective, TranslatePipe],
  template: `
    <section class="decklist-section">
      <div class="decklist-head">
        <h2 class="sub-title">{{ 'riftbound.decklistTitle' | t:{ name: deckTitle() } }}</h2>
        <p class="section-subtext">
          Legends ({{ decklist().legends.length }}) · Main Deck ({{ mainDeckCount() }}) · Sideboard ({{ sumCards(decklist().sideboard) }})
        </p>
      </div>

      <!-- Barra de herramientas: Modo Visual a la izquierda + acciones a la derecha -->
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
          <button
            type="button"
            class="copy-list-btn touch-target"
            (click)="copyDecklist()"
          >
            <app-icon [name]="copiedList() ? 'check' : 'sparkles'" [size]="16" />
            <span>{{ (copiedList() ? 'common.listCopied' : 'common.copyList') | t }}</span>
          </button>
          @if (decklistUrl(); as url) {
            <a
              [href]="url"
              target="_blank"
              rel="noopener noreferrer"
              class="source-btn touch-target"
            >
              {{ decklistSource() || 'Ripperdeck' }} ↗
            </a>
          }
        </div>
      </div>

      @if (viewMode() === 'visual') {
        <div class="visual-board">
          <!-- Bloque 1: Las 3 Legends -->
          <div class="visual-section">
            <div class="visual-section-head">
              <span class="group-title">{{ 'cyberpunk.groupCrew' | t }}</span>
              <span class="group-count tabular-nums">{{ decklist().legends.length }}</span>
            </div>
            <div class="visual-grid visual-grid--leaders">
              @for (card of legendVisualCards(); track card.name) {
                <button
                  type="button"
                  class="visual-card-tile"
                  (click)="openCard(card.name)"
                  [attr.aria-label]="'Ampliar ' + card.name"
                >
                  <span class="qty-badge tabular-nums">1×</span>
                  <span class="tile-tag">Legend</span>
                  @if (card.image; as img) {
                    <img [src]="img.url" [alt]="card.name" loading="lazy" class="tile-img" />
                  } @else {
                    <div class="tile-fallback">
                      <span class="fallback-name">{{ card.name }}</span>
                    </div>
                  }
                </button>
              }
            </div>
          </div>

          <!-- Bloque 2: Main Deck completo -->
          <div class="visual-section">
            <div class="visual-section-head">
              <span class="group-title">Main Deck (Units · Gear · Programs)</span>
              <span class="group-count tabular-nums">{{ mainDeckCount() }}</span>
            </div>
            <div class="visual-grid">
              @for (card of mainVisualCards(); track card.name + (card.tag || '')) {
                <button
                  type="button"
                  class="visual-card-tile"
                  (click)="openCard(card.name)"
                  [attr.aria-label]="'Ampliar ' + card.name"
                >
                  <span class="qty-badge tabular-nums">{{ card.quantity }}×</span>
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

          <!-- Bloque 3: Sideboard -->
          @if (sideboardVisualCards().length > 0) {
            <div class="visual-section">
              <div class="visual-section-head visual-section-head--accent">
                <span class="group-title">{{ 'cyberpunk.groupSideboard' | t }}</span>
                <span class="group-count tabular-nums">{{ sumCards(decklist().sideboard) }}</span>
              </div>
              <div class="visual-grid visual-grid--compact">
                @for (card of sideboardVisualCards(); track card.name) {
                  <button
                    type="button"
                    class="visual-card-tile"
                    (click)="openCard(card.name)"
                    [attr.aria-label]="'Ampliar ' + card.name"
                  >
                    <span class="qty-badge tabular-nums">{{ card.quantity }}×</span>
                    @if (card.image; as img) {
                      <img [src]="img.url" [alt]="card.name" loading="lazy" class="tile-img" />
                    } @else {
                      <div class="tile-fallback">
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
        <!-- MODO LISTA -->
        <div class="decklist-grid">
          <div class="decklist-col">
            <div class="decklist-card">
              <div class="decklist-group-head">
                <span class="group-title">Legends</span>
                <span class="group-count tabular-nums">{{ decklist().legends.length }}</span>
              </div>
              <ul class="decklist-items">
                @for (legend of decklist().legends; track legend) {
                  <li class="decklist-item" [appCyberpunkCardHover]="legend">
                    <span class="card-qty tabular-nums">1x</span>
                    <span class="card-label">{{ legend }}</span>
                    <span class="card-role-tag">Legend</span>
                  </li>
                }
              </ul>
            </div>

            @if (decklist().units.length > 0) {
              <div class="decklist-card">
                <div class="decklist-group-head">
                  <span class="group-title">Units</span>
                  <span class="group-count tabular-nums">{{ sumCards(decklist().units) }}</span>
                </div>
                <ul class="decklist-items">
                  @for (card of decklist().units; track card.name) {
                    <li class="decklist-item" [appCyberpunkCardHover]="card.name">
                      <span class="card-qty tabular-nums">{{ card.quantity }}x</span>
                      <span class="card-label">{{ card.name }}</span>
                    </li>
                  }
                </ul>
              </div>
            }
          </div>

          <div class="decklist-col">
            @if (decklist().gears.length > 0) {
              <div class="decklist-card">
                <div class="decklist-group-head">
                  <span class="group-title">Gear / Cyberware</span>
                  <span class="group-count tabular-nums">{{ sumCards(decklist().gears) }}</span>
                </div>
                <ul class="decklist-items">
                  @for (card of decklist().gears; track card.name) {
                    <li class="decklist-item" [appCyberpunkCardHover]="card.name">
                      <span class="card-qty tabular-nums">{{ card.quantity }}x</span>
                      <span class="card-label">{{ card.name }}</span>
                    </li>
                  }
                </ul>
              </div>
            }

            @if (decklist().programs.length > 0) {
              <div class="decklist-card">
                <div class="decklist-group-head">
                  <span class="group-title">Programs / Quickhacks</span>
                  <span class="group-count tabular-nums">{{ sumCards(decklist().programs) }}</span>
                </div>
                <ul class="decklist-items">
                  @for (card of decklist().programs; track card.name) {
                    <li class="decklist-item" [appCyberpunkCardHover]="card.name">
                      <span class="card-qty tabular-nums">{{ card.quantity }}x</span>
                      <span class="card-label">{{ card.name }}</span>
                    </li>
                  }
                </ul>
              </div>
            }

            @if (decklist().sideboard.length > 0) {
              <div class="decklist-card">
                <div class="decklist-group-head decklist-group-head--accent">
                  <span class="group-title">Sideboard</span>
                  <span class="group-count tabular-nums">{{ sumCards(decklist().sideboard) }}</span>
                </div>
                <ul class="decklist-items">
                  @for (card of decklist().sideboard; track card.name) {
                    <li class="decklist-item" [appCyberpunkCardHover]="card.name">
                      <span class="card-qty tabular-nums">{{ card.quantity }}x</span>
                      <span class="card-label">{{ card.name }}</span>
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
    .section-subtext { color: var(--text-secondary); max-width: 62ch; }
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
    .source-btn {
      background: var(--surface-card); color: var(--text-primary);
      &:hover { background: var(--surface-hover); }
    }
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
    .visual-grid--leaders {
      grid-template-columns: repeat(3, minmax(0, 168px));
    }
    .visual-grid--compact {
      grid-template-columns: repeat(auto-fill, minmax(98px, 1fr));
      @media (min-width: 720px) { grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); }
    }
    .visual-card-tile {
      position: relative; display: block; width: 100%; aspect-ratio: 744 / 1039;
      background: var(--surface-card); border: 2px solid var(--text-primary); overflow: hidden;
      transition: transform 0.14s var(--ease-out), box-shadow 0.14s ease;
      &:hover { transform: translateY(-3px); box-shadow: 0 6px 14px -4px rgba(0, 0, 0, 0.45); z-index: 2; }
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
      @media (min-width: 720px) { grid-template-columns: 1.15fr 1fr; }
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
      padding: 0 0.375rem; font-family: var(--font-display); font-size: 0.75rem; font-weight: 700;
      letter-spacing: 0.06em; text-transform: uppercase; border: 1.5px solid var(--border-hover); color: var(--text-secondary);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CyberpunkDecklistComponent {
  private readonly cardImages = inject(CyberpunkCardImagesService);

  readonly deckTitle = input.required<string>();
  readonly decklist = input.required<CyberpunkDecklist>();
  readonly decklistUrl = input<string | undefined>(undefined);
  readonly decklistSource = input<string | undefined>(undefined);

  readonly viewMode = signal<'list' | 'visual'>('list');
  readonly copiedList = signal<boolean>(false);

  readonly mainDeckCount = computed(() => {
    const dl = this.decklist();
    return this.sumCards(dl.units) + this.sumCards(dl.gears) + this.sumCards(dl.programs);
  });

  readonly legendVisualCards = computed<VisualCardEntry[]>(() =>
    this.decklist().legends.map((name) => ({
      name,
      quantity: 1,
      tag: 'Legend',
      image: this.cardImages.getCardImage(name)
    }))
  );

  readonly mainVisualCards = computed<VisualCardEntry[]>(() => {
    const dl = this.decklist();
    return [
      ...dl.units.map((c) => ({ name: c.name, quantity: c.quantity, tag: 'Unit', image: this.cardImages.getCardImage(c.name) })),
      ...dl.gears.map((c) => ({ name: c.name, quantity: c.quantity, tag: 'Gear', image: this.cardImages.getCardImage(c.name) })),
      ...dl.programs.map((c) => ({ name: c.name, quantity: c.quantity, tag: 'Program', image: this.cardImages.getCardImage(c.name) }))
    ];
  });

  readonly sideboardVisualCards = computed<VisualCardEntry[]>(() =>
    this.decklist().sideboard.map((c) => ({
      name: c.name,
      quantity: c.quantity,
      image: this.cardImages.getCardImage(c.name)
    }))
  );

  setViewMode(mode: 'list' | 'visual'): void {
    this.cardImages.clear();
    this.viewMode.set(mode);
  }

  openCard(cardName: string): void {
    this.cardImages.pinPreview(cardName);
  }

  sumCards(cards: CyberpunkCardEntry[]): number {
    return cards.reduce((acc, c) => acc + c.quantity, 0);
  }

  copyDecklist(): void {
    const dl = this.decklist();
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;

    const formatGroup = (title: string, cards: CyberpunkCardEntry[]) =>
      cards.length > 0 ? [`${title}:`, ...cards.map((c) => `${c.quantity} ${c.name}`), ''] : [];

    const text = [
      'Legends:',
      ...dl.legends.map((l) => `1 ${l}`),
      '',
      ...formatGroup('Units', dl.units),
      ...formatGroup('Gear', dl.gears),
      ...formatGroup('Programs', dl.programs),
      ...formatGroup('Sideboard', dl.sideboard)
    ]
      .join('\n')
      .trim();

    navigator.clipboard.writeText(text).then(() => {
      this.copiedList.set(true);
      setTimeout(() => this.copiedList.set(false), 2000);
    });
  }
}
