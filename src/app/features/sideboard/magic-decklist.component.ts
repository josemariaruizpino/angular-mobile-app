import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { MagicDecklist, MagicDecklistCard } from '../../core/models/sideboard.model';
import { MagicCardImage, MagicCardImagesService } from '../../core/services/magic-card-images.service';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';
import { MagicCardHoverDirective } from './magic-card-hover.directive';

interface VisualCardEntry {
  name: string;
  quantity: number;
  tag: string;
  image?: MagicCardImage;
}

interface DecklistGroup {
  labelKey: 'magic.groupCreatures' | 'magic.groupPlaneswalkers' | 'magic.groupInstants' | 'magic.groupSorceries' | 'magic.groupArtifacts' | 'magic.groupEnchantments' | 'magic.groupLands';
  cards: MagicDecklistCard[];
}

@Component({
  selector: 'app-magic-decklist',
  standalone: true,
  imports: [IconComponent, MagicCardHoverDirective, TranslatePipe],
  template: `
    <section class="decklist-section">
      <div class="decklist-head">
        <h2 class="sub-title">{{ 'magic.decklistTitle' | t:{ name: deckName() } }}</h2>
        <p class="section-subtext">
          Main Deck ({{ mainDeckCount() }}) · {{ 'magic.groupLands' | t }} ({{ sumCards(decklist().lands) }}) · Sideboard ({{ sumCards(decklist().sideboard) }})
        </p>
      </div>

      <!-- Barra de herramientas: Modo Visual / Lista + Copiar lista + MTGGoldfish -->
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
          @if (decklist().sourceUrl; as url) {
            <a [href]="url" target="_blank" rel="noopener noreferrer" class="source-btn touch-target">
              {{ decklist().source || 'MTGGoldfish' }} ↗
            </a>
          }
        </div>
      </div>

      @if (viewMode() === 'visual') {
        <!-- MODO VISUAL -->
        <div class="visual-board">
          <div class="visual-section">
            <div class="visual-section-head">
              <span class="group-title">Main Deck</span>
              <span class="group-count tabular-nums">{{ mainDeckCount() }}</span>
            </div>
            <div class="visual-grid">
              @for (card of mainVisualCards(); track card.name + card.tag) {
                <button
                  type="button"
                  class="visual-card-tile"
                  (click)="openCard(card.name)"
                  [attr.aria-label]="'common.enlargeCard' | t:{ name: card.name }"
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

          @if (sideboardVisualCards().length > 0) {
            <div class="visual-section">
              <div class="visual-section-head visual-section-head--accent">
                <span class="group-title">Sideboard</span>
                <span class="group-count tabular-nums">{{ sumCards(decklist().sideboard) }}</span>
              </div>
              <div class="visual-grid visual-grid--compact">
                @for (card of sideboardVisualCards(); track card.name) {
                  <button
                    type="button"
                    class="visual-card-tile"
                    (click)="openCard(card.name)"
                    [attr.aria-label]="'common.enlargeCard' | t:{ name: card.name }"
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
            @for (group of leftGroups(); track group.labelKey) {
              <div class="decklist-card">
                <div class="decklist-group-head">
                  <span class="group-title">{{ group.labelKey | t }}</span>
                  <span class="group-count tabular-nums">{{ sumCards(group.cards) }}</span>
                </div>
                <ul class="decklist-items">
                  @for (card of group.cards; track card.name) {
                    <li class="decklist-item" [appMagicCardHover]="card.name">
                      <span class="card-qty tabular-nums">{{ card.quantity }}x</span>
                      <span class="card-label">{{ card.name }}</span>
                    </li>
                  }
                </ul>
              </div>
            }
          </div>

          <div class="decklist-col">
            @if (decklist().lands.length > 0) {
              <div class="decklist-card">
                <div class="decklist-group-head">
                  <span class="group-title">{{ 'magic.groupLands' | t }}</span>
                  <span class="group-count tabular-nums">{{ sumCards(decklist().lands) }}</span>
                </div>
                <ul class="decklist-items">
                  @for (card of decklist().lands; track card.name) {
                    <li class="decklist-item" [appMagicCardHover]="card.name">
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
                    <li class="decklist-item" [appMagicCardHover]="card.name">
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
    .section-subtext { color: var(--text-secondary); }

    .decklist-toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.625rem; }
    .view-mode-switch { display: inline-flex; border: 2px solid var(--text-primary); background: var(--surface-card); }
    .mode-btn {
      gap: 0.375rem;
      padding: 0 0.875rem;
      font-family: var(--font-display);
      font-size: 1.05rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--text-primary);
      & + .mode-btn { border-left: 2px solid var(--text-primary); }
      &:hover { background: var(--surface-hover); }
      &.active { background: var(--accent); color: var(--accent-contrast); }
    }

    .decklist-actions { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .copy-list-btn, .source-btn {
      display: inline-flex;
      align-items: center;
      gap: 0.375rem;
      padding: 0 0.875rem;
      border: 2px solid var(--text-primary);
      font-family: var(--font-display);
      font-size: 1rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      text-decoration: none;
      cursor: pointer;
    }
    .copy-list-btn { background: var(--text-primary); color: var(--bg-app); }
    .source-btn { background: var(--surface-card); color: var(--text-primary); }

    .visual-board { display: grid; gap: 1.25rem; }
    .visual-section { border: 2px solid var(--text-primary); background: var(--surface-card); }
    .visual-section-head, .decklist-group-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.5rem 0.875rem;
      background: var(--text-primary);
      color: var(--bg-app);
      &.visual-section-head--accent, &.decklist-group-head--accent { background: var(--accent); color: var(--accent-contrast); }
    }
    .group-title { font-family: var(--font-display); font-size: 1.15rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; }
    .group-count { min-width: 1.75rem; padding: 0 0.375rem; background: var(--bg-app); color: var(--text-primary); font-family: var(--font-display); font-size: 1rem; font-weight: 800; text-align: center; }

    .visual-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 0.5rem;
      padding: 0.75rem;
      @media (min-width: 640px) { grid-template-columns: repeat(5, 1fr); }
      @media (min-width: 960px) { grid-template-columns: repeat(6, 1fr); }
    }
    .visual-card-tile {
      position: relative;
      padding: 0;
      border: 1px solid var(--border-subtle);
      background: #14110f;
      aspect-ratio: 5 / 7;
      overflow: hidden;
      cursor: pointer;
      border-radius: 6px;
    }
    .tile-img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .qty-badge {
      position: absolute;
      top: 5px;
      left: 5px;
      z-index: 2;
      padding: 0.1rem 0.4rem;
      background: rgba(20, 17, 15, 0.9);
      color: #fff;
      font-family: var(--font-display);
      font-size: 0.9rem;
      font-weight: 800;
      border: 1px solid rgba(255, 255, 255, 0.35);
    }
    .tile-fallback { display: flex; flex-direction: column; justify-content: center; align-items: center; height: 100%; padding: 0.5rem; text-align: center; color: #fff; font-size: 0.78rem; }
    .fallback-type { font-size: 0.65rem; opacity: 0.7; text-transform: uppercase; }

    .decklist-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 1rem;
      @media (min-width: 768px) { grid-template-columns: 1fr 1fr; align-items: start; }
    }
    .decklist-col { display: grid; gap: 1rem; }
    .decklist-card { border: 2px solid var(--text-primary); background: var(--surface-card); }
    .decklist-items { list-style: none; margin: 0; padding: 0; }
    .decklist-item {
      display: flex;
      align-items: baseline;
      gap: 0.625rem;
      padding: 0.5rem 0.875rem;
      border-bottom: 1px solid var(--border-subtle);
      cursor: pointer;
      &:last-child { border-bottom: 0; }
      &:hover { background: var(--surface-hover); }
    }
    .card-qty { min-width: 1.875rem; font-family: var(--font-display); font-size: 1.25rem; font-weight: 800; color: var(--accent); line-height: 1; }
    .card-label { flex: 1; font-size: 0.96875rem; font-weight: 600; color: var(--text-primary); }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MagicDecklistComponent {
  private readonly cardImages = inject(MagicCardImagesService);

  readonly deckName = input.required<string>();
  readonly decklist = input.required<MagicDecklist>();

  readonly viewMode = signal<'list' | 'visual'>('list');
  readonly copiedList = signal<boolean>(false);

  readonly leftGroups = computed<DecklistGroup[]>(() => {
    const dl = this.decklist();
    const candidates: DecklistGroup[] = [
      { labelKey: 'magic.groupCreatures', cards: dl.creatures },
      { labelKey: 'magic.groupPlaneswalkers', cards: dl.planeswalkers },
      { labelKey: 'magic.groupInstants', cards: dl.instants },
      { labelKey: 'magic.groupSorceries', cards: dl.sorceries },
      { labelKey: 'magic.groupArtifacts', cards: dl.artifacts },
      { labelKey: 'magic.groupEnchantments', cards: dl.enchantments }
    ];
    return candidates.filter((g) => g.cards.length > 0);
  });

  readonly mainDeckCount = computed(() => {
    const dl = this.decklist();
    return (
      this.sumCards(dl.creatures) +
      this.sumCards(dl.planeswalkers) +
      this.sumCards(dl.instants) +
      this.sumCards(dl.sorceries) +
      this.sumCards(dl.artifacts) +
      this.sumCards(dl.enchantments) +
      this.sumCards(dl.lands)
    );
  });

  readonly mainVisualCards = computed<VisualCardEntry[]>(() => {
    const dl = this.decklist();
    const mapGroup = (cards: MagicDecklistCard[], tag: string) =>
      cards.map((c) => ({
        name: c.name,
        quantity: c.quantity,
        tag,
        image: this.cardImages.getCardImage(c.name)
      }));
    return [
      ...mapGroup(dl.creatures, 'Creature'),
      ...mapGroup(dl.planeswalkers, 'Planeswalker'),
      ...mapGroup(dl.instants, 'Instant'),
      ...mapGroup(dl.sorceries, 'Sorcery'),
      ...mapGroup(dl.artifacts, 'Artifact'),
      ...mapGroup(dl.enchantments, 'Enchantment'),
      ...mapGroup(dl.lands, 'Land')
    ];
  });

  readonly sideboardVisualCards = computed<VisualCardEntry[]>(() =>
    this.decklist().sideboard.map((c) => ({
      name: c.name,
      quantity: c.quantity,
      tag: 'Sideboard',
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

  sumCards(cards: MagicDecklistCard[]): number {
    return cards.reduce((acc, c) => acc + c.quantity, 0);
  }

  copyDecklist(): void {
    const dl = this.decklist();
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;

    const mainCards = [
      ...dl.creatures,
      ...dl.planeswalkers,
      ...dl.instants,
      ...dl.sorceries,
      ...dl.artifacts,
      ...dl.enchantments,
      ...dl.lands
    ];

    const lines = [
      ...mainCards.map((c) => `${c.quantity} ${c.name}`),
      '',
      'Sideboard',
      ...dl.sideboard.map((c) => `${c.quantity} ${c.name}`)
    ];

    navigator.clipboard.writeText(lines.join('\n').trim()).then(() => {
      this.copiedList.set(true);
      setTimeout(() => this.copiedList.set(false), 2000);
    });
  }
}
