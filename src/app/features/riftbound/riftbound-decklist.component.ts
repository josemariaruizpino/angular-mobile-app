import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RiftboundCatalogCard } from '../../core/models/collection.model';
import { DecklistCard, RiftboundDecklist } from '../../core/models/riftbound.model';
import { CollectionService, normalizeRiftboundCardName } from '../../core/services/collection.service';
import { RiftboundCardImage, RiftboundCardImagesService } from '../../core/services/riftbound-card-images.service';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { RiftboundCardHoverDirective } from './riftbound-card-hover.directive';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

interface VisualCardEntry {
  name: string;
  quantity: number;
  tag?: string;
  image?: RiftboundCardImage;
}

@Component({
  selector: 'app-riftbound-decklist',
  standalone: true,
  imports: [RouterLink, IconComponent, RiftboundCardHoverDirective, TranslatePipe],
  template: `
    <section class="decklist-section">
      <div class="decklist-head">
        <h2 class="sub-title">{{ 'riftbound.decklistTitle' | t:{ name: champion() } }}</h2>
        <p class="section-subtext">
          Main Deck ({{ mainDeckCount() }}) · {{ 'riftbound.battlefields' | t }} ({{ sumCards(decklist().battlefields) }}) · {{ 'riftbound.runes' | t }} ({{ sumCards(decklist().runes) }}) · Sideboard ({{ sumCards(decklist().sideboard) }})
        </p>
        @if (decklistEvent(); as ev) {
          <p class="decklist-event-badge">
            <app-icon name="trophy" [size]="14" />
            <span>{{ ev }}</span>
          </p>
        }
      </div>

      <!-- Barra de herramientas: botón Modo Visual a la izquierda + acciones a la derecha -->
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
            class="compare-btn touch-target"
            [class.active]="compareMode()"
            [attr.aria-pressed]="compareMode()"
            (click)="toggleCompareCollection()"
          >
            <app-icon name="layers" [size]="16" />
            <span>{{ (compareMode() ? 'riftbound.compareActive' : 'riftbound.compareCollection') | t }}</span>
          </button>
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
              class="riftdecks-btn touch-target"
            >
              {{ decklistSource() || 'Riftwatch' }} ↗
            </a>
          }
        </div>
      </div>

      <!-- Resumen de comparativa con Mi Colección -->
      @if (compareMode()) {
        @let stats = comparisonSummary();
        <div class="compare-banner" role="status">
          <div class="compare-banner-stats">
            <span class="compare-pill compare-pill--owned tabular-nums">
              ✓ {{ stats.ownedCopies }}/{{ stats.totalCopies }} ({{ stats.pct }}%)
            </span>
            <span class="compare-pill compare-pill--missing tabular-nums">
              ✕ {{ 'riftbound.compareMissingCount' | t:{ count: stats.missingCopies } }}
            </span>
            @if (stats.missingCostEur > 0) {
              <span class="compare-pill compare-pill--price tabular-nums">
                ~€{{ stats.missingCostEur.toFixed(2) }} Cardmarket
              </span>
            }
          </div>
          <a routerLink="/collection" class="compare-manage-link">
            {{ 'riftbound.goToCollection' | t }} →
          </a>
        </div>
      }

      @if (viewMode() === 'visual') {
        <!-- MODO VISUAL: Lienzo completo con todas las cartas (estilo RiftDecks) -->
        <div class="visual-board">
          <!-- Bloque 1: Leyenda, Campeón y Battlefields -->
          <div class="visual-section">
            <div class="visual-section-head">
              <span class="group-title">{{ 'riftbound.groupLeaders' | t }}</span>
              <span class="group-count tabular-nums">{{ 2 + sumCards(decklist().battlefields) }}</span>
            </div>
            <div class="visual-grid visual-grid--leaders">
              @for (card of leaderCards(); track card.name + (card.tag || '')) {
                <button
                  type="button"
                  class="visual-card-tile"
                  [class.is-landscape]="card.image?.orientation === 'landscape'"
                  [class.cmp-owned]="compareMode() && isCardOwned(card.name, card.quantity)"
                  [class.cmp-missing]="compareMode() && !isCardOwned(card.name, card.quantity)"
                  (click)="openCard(card.name)"
                  [attr.aria-label]="'Ampliar ' + card.name"
                >
                  <span class="qty-badge tabular-nums">{{ card.quantity }}×</span>
                  @if (compareMode()) {
                    <span class="cmp-tile-badge tabular-nums" [class.is-ok]="isCardOwned(card.name, card.quantity)">
                      {{ getOwnedCount(card.name) }}/{{ card.quantity }}
                    </span>
                  }
                  @if (card.tag) {
                    <span class="tile-tag">{{ card.tag }}</span>
                  }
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

          <!-- Bloque 2: Main Deck completo (Unidades, Hechizos y Gears) -->
          <div class="visual-section">
            <div class="visual-section-head">
              <span class="group-title">Main Deck</span>
              <span class="group-count tabular-nums">{{ mainDeckCount() }}</span>
            </div>
            <div class="visual-grid">
              @for (card of mainVisualCards(); track card.name + (card.tag || '')) {
                <button
                  type="button"
                  class="visual-card-tile"
                  [class.cmp-owned]="compareMode() && isCardOwned(card.name, card.quantity)"
                  [class.cmp-missing]="compareMode() && !isCardOwned(card.name, card.quantity)"
                  (click)="openCard(card.name)"
                  [attr.aria-label]="'Ampliar ' + card.name"
                >
                  <span class="qty-badge tabular-nums">{{ card.quantity }}×</span>
                  @if (compareMode()) {
                    <span class="cmp-tile-badge tabular-nums" [class.is-ok]="isCardOwned(card.name, card.quantity)">
                      {{ getOwnedCount(card.name) }}/{{ card.quantity }}
                    </span>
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

          <!-- Bloque 3: Runas y Sideboard -->
          <div class="visual-bottom-split">
            <div class="visual-section">
              <div class="visual-section-head">
                <span class="group-title">{{ 'riftbound.runes' | t }}</span>
                <span class="group-count tabular-nums">{{ sumCards(decklist().runes) }}</span>
              </div>
              <div class="visual-grid visual-grid--compact">
                @for (card of runeVisualCards(); track card.name) {
                  <button
                    type="button"
                    class="visual-card-tile"
                    [class.cmp-owned]="compareMode() && isCardOwned(card.name, card.quantity)"
                    [class.cmp-missing]="compareMode() && !isCardOwned(card.name, card.quantity)"
                    (click)="openCard(card.name)"
                    [attr.aria-label]="'Ampliar ' + card.name"
                  >
                    <span class="qty-badge tabular-nums">{{ card.quantity }}×</span>
                    @if (compareMode()) {
                      <span class="cmp-tile-badge tabular-nums" [class.is-ok]="isCardOwned(card.name, card.quantity)">
                        {{ getOwnedCount(card.name) }}/{{ card.quantity }}
                      </span>
                    }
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
        </div>
      } @else {
        <!-- MODO LISTA: Tablas detalladas con hover sobre cada carta -->
        <div class="decklist-grid">
          <div class="decklist-col">
            <div class="decklist-card">
              <div class="decklist-group-head">
                <span class="group-title">{{ 'riftbound.groupLegendChamp' | t }}</span>
                <span class="group-count tabular-nums">2</span>
              </div>
              <ul class="decklist-items">
                <li
                  class="decklist-item"
                  [class.cmp-owned]="compareMode() && isCardOwned(decklist().legend, 1)"
                  [class.cmp-missing]="compareMode() && !isCardOwned(decklist().legend, 1)"
                  [appRiftboundCardHover]="decklist().legend"
                >
                  <span class="card-qty tabular-nums">1x</span>
                  <span class="card-label">{{ decklist().legend }}</span>
                  @if (compareMode()) {
                    @if (!isCardOwned(decklist().legend, 1)) {
                      <a
                        [href]="getCardmarketUrl(decklist().legend)"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="cm-price-link tabular-nums"
                        (click)="$event.stopPropagation()"
                        [title]="'riftbound.buyOnCardmarket' | t:{ name: decklist().legend }"
                      >
                        @if (getMissingCost(decklist().legend, 1); as cost) {
                          ~€{{ cost.toFixed(2) }}
                        } @else {
                          CM
                        }
                        ↗
                      </a>
                    }
                    <span class="cmp-badge tabular-nums" [class.is-ok]="isCardOwned(decklist().legend, 1)">
                      {{ isCardOwned(decklist().legend, 1) ? '✓' : '✕' }} {{ getOwnedCount(decklist().legend) }}/1
                    </span>
                  }
                  <span class="card-role-tag">Legend</span>
                </li>
                <li
                  class="decklist-item"
                  [class.cmp-owned]="compareMode() && isCardOwned(decklist().champion, 1)"
                  [class.cmp-missing]="compareMode() && !isCardOwned(decklist().champion, 1)"
                  [appRiftboundCardHover]="decklist().champion"
                >
                  <span class="card-qty tabular-nums">1x</span>
                  <span class="card-label">{{ decklist().champion }}</span>
                  @if (compareMode()) {
                    @if (!isCardOwned(decklist().champion, 1)) {
                      <a
                        [href]="getCardmarketUrl(decklist().champion)"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="cm-price-link tabular-nums"
                        (click)="$event.stopPropagation()"
                        [title]="'riftbound.buyOnCardmarket' | t:{ name: decklist().champion }"
                      >
                        @if (getMissingCost(decklist().champion, 1); as cost) {
                          ~€{{ cost.toFixed(2) }}
                        } @else {
                          CM
                        }
                        ↗
                      </a>
                    }
                    <span class="cmp-badge tabular-nums" [class.is-ok]="isCardOwned(decklist().champion, 1)">
                      {{ isCardOwned(decklist().champion, 1) ? '✓' : '✕' }} {{ getOwnedCount(decklist().champion) }}/1
                    </span>
                  }
                  <span class="card-role-tag">Champion</span>
                </li>
              </ul>
            </div>

            @if (decklist().units.length > 0) {
              <div class="decklist-card">
                <div class="decklist-group-head">
                  <span class="group-title">{{ 'riftbound.groupUnits' | t }}</span>
                  <span class="group-count tabular-nums">{{ sumCards(decklist().units) }}</span>
                </div>
                <ul class="decklist-items">
                  @for (card of decklist().units; track card.name) {
                    <li
                      class="decklist-item"
                      [class.cmp-owned]="compareMode() && isCardOwned(card.name, card.quantity)"
                      [class.cmp-missing]="compareMode() && !isCardOwned(card.name, card.quantity)"
                      [appRiftboundCardHover]="card.name"
                    >
                      <span class="card-qty tabular-nums">{{ card.quantity }}x</span>
                      <span class="card-label">{{ card.name }}</span>
                      @if (compareMode()) {
                        @if (!isCardOwned(card.name, card.quantity)) {
                          <a
                            [href]="getCardmarketUrl(card.name)"
                            target="_blank"
                            rel="noopener noreferrer"
                            class="cm-price-link tabular-nums"
                            (click)="$event.stopPropagation()"
                            [title]="'riftbound.buyOnCardmarket' | t:{ name: card.name }"
                          >
                            @if (getMissingCost(card.name, card.quantity); as cost) {
                              ~€{{ cost.toFixed(2) }}
                            } @else {
                              CM
                            }
                            ↗
                          </a>
                        }
                        <span class="cmp-badge tabular-nums" [class.is-ok]="isCardOwned(card.name, card.quantity)">
                          {{ isCardOwned(card.name, card.quantity) ? '✓' : '✕' }} {{ getOwnedCount(card.name) }}/{{ card.quantity }}
                        </span>
                      }
                    </li>
                  }
                </ul>
              </div>
            }

            @if (decklist().spells.length > 0) {
              <div class="decklist-card">
                <div class="decklist-group-head">
                  <span class="group-title">{{ 'riftbound.groupSpells' | t }}</span>
                  <span class="group-count tabular-nums">{{ sumCards(decklist().spells) }}</span>
                </div>
                <ul class="decklist-items">
                  @for (card of decklist().spells; track card.name) {
                    <li
                      class="decklist-item"
                      [class.cmp-owned]="compareMode() && isCardOwned(card.name, card.quantity)"
                      [class.cmp-missing]="compareMode() && !isCardOwned(card.name, card.quantity)"
                      [appRiftboundCardHover]="card.name"
                    >
                      <span class="card-qty tabular-nums">{{ card.quantity }}x</span>
                      <span class="card-label">{{ card.name }}</span>
                      @if (compareMode()) {
                        @if (!isCardOwned(card.name, card.quantity)) {
                          <a
                            [href]="getCardmarketUrl(card.name)"
                            target="_blank"
                            rel="noopener noreferrer"
                            class="cm-price-link tabular-nums"
                            (click)="$event.stopPropagation()"
                            [title]="'riftbound.buyOnCardmarket' | t:{ name: card.name }"
                          >
                            @if (getMissingCost(card.name, card.quantity); as cost) {
                              ~€{{ cost.toFixed(2) }}
                            } @else {
                              CM
                            }
                            ↗
                          </a>
                        }
                        <span class="cmp-badge tabular-nums" [class.is-ok]="isCardOwned(card.name, card.quantity)">
                          {{ isCardOwned(card.name, card.quantity) ? '✓' : '✕' }} {{ getOwnedCount(card.name) }}/{{ card.quantity }}
                        </span>
                      }
                    </li>
                  }
                </ul>
              </div>
            }

            @if (decklist().gears.length > 0) {
              <div class="decklist-card">
                <div class="decklist-group-head">
                  <span class="group-title">{{ 'riftbound.groupGears' | t }}</span>
                  <span class="group-count tabular-nums">{{ sumCards(decklist().gears) }}</span>
                </div>
                <ul class="decklist-items">
                  @for (card of decklist().gears; track card.name) {
                    <li
                      class="decklist-item"
                      [class.cmp-owned]="compareMode() && isCardOwned(card.name, card.quantity)"
                      [class.cmp-missing]="compareMode() && !isCardOwned(card.name, card.quantity)"
                      [appRiftboundCardHover]="card.name"
                    >
                      <span class="card-qty tabular-nums">{{ card.quantity }}x</span>
                      <span class="card-label">{{ card.name }}</span>
                      @if (compareMode()) {
                        @if (!isCardOwned(card.name, card.quantity)) {
                          <a
                            [href]="getCardmarketUrl(card.name)"
                            target="_blank"
                            rel="noopener noreferrer"
                            class="cm-price-link tabular-nums"
                            (click)="$event.stopPropagation()"
                            [title]="'riftbound.buyOnCardmarket' | t:{ name: card.name }"
                          >
                            @if (getMissingCost(card.name, card.quantity); as cost) {
                              ~€{{ cost.toFixed(2) }}
                            } @else {
                              CM
                            }
                            ↗
                          </a>
                        }
                        <span class="cmp-badge tabular-nums" [class.is-ok]="isCardOwned(card.name, card.quantity)">
                          {{ isCardOwned(card.name, card.quantity) ? '✓' : '✕' }} {{ getOwnedCount(card.name) }}/{{ card.quantity }}
                        </span>
                      }
                    </li>
                  }
                </ul>
              </div>
            }
          </div>

          <div class="decklist-col">
            <div class="decklist-card">
              <div class="decklist-group-head">
                <span class="group-title">Battlefields</span>
                <span class="group-count tabular-nums">{{ sumCards(decklist().battlefields) }}</span>
              </div>
              <ul class="decklist-items">
                @for (card of decklist().battlefields; track card.name) {
                  <li
                    class="decklist-item"
                    [class.cmp-owned]="compareMode() && isCardOwned(card.name, card.quantity)"
                    [class.cmp-missing]="compareMode() && !isCardOwned(card.name, card.quantity)"
                    [appRiftboundCardHover]="card.name"
                  >
                    <span class="card-qty tabular-nums">{{ card.quantity }}x</span>
                    <span class="card-label">{{ card.name }}</span>
                    @if (compareMode()) {
                      @if (!isCardOwned(card.name, card.quantity)) {
                        <a
                          [href]="getCardmarketUrl(card.name)"
                          target="_blank"
                          rel="noopener noreferrer"
                          class="cm-price-link tabular-nums"
                          (click)="$event.stopPropagation()"
                          [title]="'riftbound.buyOnCardmarket' | t:{ name: card.name }"
                        >
                          @if (getMissingCost(card.name, card.quantity); as cost) {
                            ~€{{ cost.toFixed(2) }}
                          } @else {
                            CM
                          }
                          ↗
                        </a>
                      }
                      <span class="cmp-badge tabular-nums" [class.is-ok]="isCardOwned(card.name, card.quantity)">
                        {{ isCardOwned(card.name, card.quantity) ? '✓' : '✕' }} {{ getOwnedCount(card.name) }}/{{ card.quantity }}
                      </span>
                    }
                  </li>
                }
              </ul>
            </div>

            <div class="decklist-card">
              <div class="decklist-group-head">
                <span class="group-title">{{ 'riftbound.runes' | t }}</span>
                <span class="group-count tabular-nums">{{ sumCards(decklist().runes) }}</span>
              </div>
              <ul class="decklist-items">
                @for (card of decklist().runes; track card.name) {
                  <li
                    class="decklist-item"
                    [class.cmp-owned]="compareMode() && isCardOwned(card.name, card.quantity)"
                    [class.cmp-missing]="compareMode() && !isCardOwned(card.name, card.quantity)"
                    [appRiftboundCardHover]="card.name"
                  >
                    <span class="card-qty tabular-nums">{{ card.quantity }}x</span>
                    <span class="card-label">{{ card.name }}</span>
                    @if (compareMode()) {
                      @if (!isCardOwned(card.name, card.quantity)) {
                        <a
                          [href]="getCardmarketUrl(card.name)"
                          target="_blank"
                          rel="noopener noreferrer"
                          class="cm-price-link tabular-nums"
                          (click)="$event.stopPropagation()"
                          [title]="'riftbound.buyOnCardmarket' | t:{ name: card.name }"
                        >
                          @if (getMissingCost(card.name, card.quantity); as cost) {
                            ~€{{ cost.toFixed(2) }}
                          } @else {
                            CM
                          }
                          ↗
                        </a>
                      }
                      <span class="cmp-badge tabular-nums" [class.is-ok]="isCardOwned(card.name, card.quantity)">
                        {{ isCardOwned(card.name, card.quantity) ? '✓' : '✕' }} {{ getOwnedCount(card.name) }}/{{ card.quantity }}
                      </span>
                    }
                  </li>
                }
              </ul>
            </div>

            @if (decklist().sideboard.length > 0) {
              <div class="decklist-card">
                <div class="decklist-group-head decklist-group-head--accent">
                  <span class="group-title">Sideboard</span>
                  <span class="group-count tabular-nums">{{ sumCards(decklist().sideboard) }}</span>
                </div>
                <ul class="decklist-items">
                  @for (card of decklist().sideboard; track card.name) {
                    <li
                      class="decklist-item"
                      [class.cmp-owned]="compareMode() && isCardOwned(card.name, card.quantity)"
                      [class.cmp-missing]="compareMode() && !isCardOwned(card.name, card.quantity)"
                      [appRiftboundCardHover]="card.name"
                    >
                      <span class="card-qty tabular-nums">{{ card.quantity }}x</span>
                      <span class="card-label">{{ card.name }}</span>
                      @if (compareMode()) {
                        @if (!isCardOwned(card.name, card.quantity)) {
                          <a
                            [href]="getCardmarketUrl(card.name)"
                            target="_blank"
                            rel="noopener noreferrer"
                            class="cm-price-link tabular-nums"
                            (click)="$event.stopPropagation()"
                            [title]="'riftbound.buyOnCardmarket' | t:{ name: card.name }"
                          >
                            @if (getMissingCost(card.name, card.quantity); as cost) {
                              ~€{{ cost.toFixed(2) }}
                            } @else {
                              CM
                            }
                            ↗
                          </a>
                        }
                        <span class="cmp-badge tabular-nums" [class.is-ok]="isCardOwned(card.name, card.quantity)">
                          {{ isCardOwned(card.name, card.quantity) ? '✓' : '✕' }} {{ getOwnedCount(card.name) }}/{{ card.quantity }}
                        </span>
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
    .decklist-section {
      display: grid;
      gap: 1rem;
    }

    .sub-title {
      font-size: 1.75rem;
      font-weight: 800;
    }

    .section-subtext {
      color: var(--text-secondary);
      max-width: 62ch;
    }

    .decklist-event-badge {
      display: inline-flex;
      align-items: center;
      gap: 0.375rem;
      margin-top: 0.375rem;
      padding: 0.25rem 0.625rem;
      background: var(--surface-card);
      border: 1.5px solid var(--text-primary);
      font-size: 0.875rem;
      font-weight: 600;
      color: var(--text-primary);
    }

    .decklist-toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.625rem;
    }

    .view-mode-switch {
      display: inline-flex;
      border: 2px solid var(--text-primary);
      background: var(--surface-card);
    }

    .mode-btn {
      gap: 0.375rem;
      padding: 0 0.875rem;
      font-family: var(--font-display);
      font-size: 1.0625rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--text-primary);

      & + .mode-btn {
        border-left: 2px solid var(--text-primary);
      }

      &:hover {
        background: var(--surface-hover);
      }

      &.active {
        background: var(--accent);
        color: var(--accent-contrast);
      }
    }

    .decklist-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }

    .copy-list-btn,
    .riftdecks-btn {
      gap: 0.375rem;
      padding: 0 0.875rem;
      font-family: var(--font-display);
      font-size: 1.0625rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      border: 2px solid var(--text-primary);
    }

    .copy-list-btn {
      background: var(--text-primary);
      color: var(--bg-app);

      &:hover {
        background: var(--accent);
        border-color: var(--accent);
        color: var(--accent-contrast);
      }
    }

    .riftdecks-btn {
      background: var(--surface-card);
      color: var(--text-primary);

      &:hover {
        background: var(--surface-hover);
      }
    }

    /* MODO VISUAL (Galería completa de cartas) */
    .visual-board {
      display: grid;
      gap: 1rem;
      padding: 0.875rem;
      background: var(--surface-subtle);
      border: 3px solid var(--text-primary);
    }

    .visual-section {
      display: grid;
      gap: 0.625rem;
    }

    .visual-section-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.4rem 0.75rem;
      background: var(--text-primary);
      color: var(--bg-app);

      &.visual-section-head--accent {
        background: var(--accent);
        color: var(--accent-contrast);
      }
    }

    .visual-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(108px, 1fr));
      gap: 0.5rem;
      align-items: start;

      @media (min-width: 720px) {
        grid-template-columns: repeat(auto-fill, minmax(136px, 1fr));
        gap: 0.625rem;
      }
    }

    .visual-grid--compact {
      grid-template-columns: repeat(auto-fill, minmax(98px, 1fr));

      @media (min-width: 720px) {
        grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
      }
    }

    .visual-bottom-split {
      display: grid;
      grid-template-columns: 1fr;
      gap: 1rem;

      @media (min-width: 820px) {
        grid-template-columns: 1fr 2fr;
      }
    }

    .visual-card-tile {
      position: relative;
      display: block;
      width: 100%;
      aspect-ratio: 744 / 1039;
      background: var(--surface-card);
      border: 2px solid var(--text-primary);
      overflow: hidden;
      transition: transform 0.14s var(--ease-out), box-shadow 0.14s ease;

      &:hover {
        transform: translateY(-3px);
        box-shadow: 0 6px 14px -4px rgba(0, 0, 0, 0.45);
        z-index: 2;
      }

      &.is-landscape {
        grid-column: span 2;
        aspect-ratio: 1039 / 744;
      }
    }

    .tile-img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .qty-badge {
      position: absolute;
      top: 4px;
      right: 4px;
      z-index: 2;
      padding: 0.1rem 0.4rem;
      background: var(--accent);
      color: var(--accent-contrast);
      border: 1.5px solid var(--text-primary);
      font-family: var(--font-display);
      font-size: 1rem;
      font-weight: 800;
      line-height: 1.2;
    }

    .tile-tag {
      position: absolute;
      bottom: 4px;
      left: 4px;
      z-index: 2;
      padding: 0.05rem 0.35rem;
      background: var(--text-primary);
      color: var(--bg-app);
      font-family: var(--font-display);
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }

    .tile-fallback {
      width: 100%;
      height: 100%;
      padding: 0.75rem 0.5rem;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 0.25rem;
      text-align: center;
      background: linear-gradient(160deg, var(--surface-card) 0%, var(--surface-hover) 100%);
    }

    .fallback-type {
      font-family: var(--font-display);
      font-size: 0.75rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--accent);
    }

    .fallback-name {
      font-family: var(--font-display);
      font-size: 1.0625rem;
      font-weight: 800;
      line-height: 1.1;
      text-transform: uppercase;
      color: var(--text-primary);
    }

    /* MODO LISTA */
    .decklist-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 1rem;
      align-items: start;

      @media (min-width: 720px) {
        grid-template-columns: 1.25fr 1fr;
      }
    }

    .decklist-col {
      display: grid;
      gap: 0.875rem;
    }

    .decklist-card {
      background: var(--surface-card);
      border: 2px solid var(--text-primary);
    }

    .decklist-group-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.5rem 0.875rem;
      background: var(--text-primary);
      color: var(--bg-app);

      &.decklist-group-head--accent {
        background: var(--accent);
        color: var(--accent-contrast);
      }
    }

    .group-title {
      font-family: var(--font-display);
      font-size: 1.1875rem;
      font-weight: 800;
      letter-spacing: 0.07em;
      text-transform: uppercase;
    }

    .group-count {
      min-width: 1.75rem;
      padding: 0 0.375rem;
      background: var(--bg-app);
      color: var(--text-primary);
      font-family: var(--font-display);
      font-size: 1rem;
      font-weight: 800;
      text-align: center;
      line-height: 1.4;
    }

    .decklist-items {
      list-style: none;
    }

    .decklist-item {
      display: flex;
      align-items: baseline;
      gap: 0.625rem;
      padding: 0.5rem 0.875rem;
      border-bottom: 1px solid var(--border-subtle);

      &:last-child {
        border-bottom: 0;
      }
    }

    .card-qty {
      min-width: 1.875rem;
      font-family: var(--font-display);
      font-size: 1.25rem;
      font-weight: 800;
      color: var(--accent);
      line-height: 1;
    }

    .card-label {
      flex: 1;
      font-size: 0.96875rem;
      font-weight: 600;
      color: var(--text-primary);
    }

    .card-role-tag {
      padding: 0 0.375rem;
      font-family: var(--font-display);
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      border: 1.5px solid var(--border-hover);
      color: var(--text-secondary);
    }

    .compare-btn {
      display: inline-flex;
      align-items: center;
      gap: 0.375rem;
      padding: 0 0.875rem;
      border: 2px solid var(--text-primary);
      background: var(--surface-card);
      color: var(--text-primary);
      font-family: var(--font-display);
      font-size: 1rem;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      cursor: pointer;
      &.active { background: var(--text-primary); color: var(--bg-app); }
    }

    .compare-banner {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      padding: 0.6rem 0.85rem;
      border: 1.5px solid var(--border-strong);
      background: var(--surface-card);
    }

    .compare-banner-stats { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .compare-pill { font-family: var(--font-display); font-size: 0.9rem; font-weight: 800; padding: 0.15rem 0.5rem; border-radius: var(--radius-xs); }
    .compare-pill--owned { background: rgba(12, 122, 69, 0.14); color: var(--mark-favorable); }
    .compare-pill--missing { background: rgba(200, 20, 27, 0.12); color: var(--mark-unfavorable); }
    .compare-pill--price { background: var(--surface-subtle); border: 1px solid var(--border-subtle); color: var(--text-primary); }
    .compare-manage-link { font-family: var(--font-display); font-size: 0.88rem; font-weight: 700; text-transform: uppercase; color: var(--accent); text-decoration: none; }

    .cm-price-link {
      font-family: var(--font-display);
      font-size: 0.78rem;
      font-weight: 700;
      padding: 0.08rem 0.4rem;
      border: 1px solid var(--border-hover);
      border-radius: var(--radius-xs);
      background: var(--surface-card);
      color: var(--text-primary);
      text-decoration: none;
      white-space: nowrap;
      &:hover { border-color: var(--accent); color: var(--accent); }
    }

    .decklist-item.cmp-owned { border-left: 4px solid var(--mark-favorable); background: rgba(12, 122, 69, 0.09); }
    .decklist-item.cmp-missing { border-left: 4px solid var(--mark-unfavorable); background: rgba(200, 20, 27, 0.09); }

    .cmp-badge {
      font-family: var(--font-display);
      font-size: 0.8rem;
      font-weight: 800;
      padding: 0.08rem 0.4rem;
      border-radius: var(--radius-xs);
      background: rgba(200, 20, 27, 0.14);
      color: var(--mark-unfavorable);
      &.is-ok { background: rgba(12, 122, 69, 0.16); color: var(--mark-favorable); }
    }

    .visual-card-tile.cmp-owned { outline: 3px solid var(--mark-favorable); outline-offset: -3px; }
    .visual-card-tile.cmp-missing { outline: 3px solid var(--mark-unfavorable); outline-offset: -3px; .tile-img { opacity: 0.55; } }
    .cmp-tile-badge {
      position: absolute;
      bottom: 6px;
      right: 6px;
      z-index: 3;
      padding: 0.1rem 0.4rem;
      font-family: var(--font-display);
      font-size: 0.78rem;
      font-weight: 800;
      background: var(--mark-unfavorable);
      color: #fff;
      &.is-ok { background: var(--mark-favorable); }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RiftboundDecklistComponent {
  private readonly cardImages = inject(RiftboundCardImagesService);
  private readonly collectionService = inject(CollectionService);

  readonly champion = input.required<string>();
  readonly decklist = input.required<RiftboundDecklist>();
  readonly decklistUrl = input<string | undefined>(undefined);
  readonly decklistSource = input<string | undefined>(undefined);
  readonly decklistEvent = input<string | undefined>(undefined);

  readonly viewMode = signal<'list' | 'visual'>('list');
  readonly copiedList = signal<boolean>(false);
  readonly compareMode = signal<boolean>(false);
  private readonly catalog = signal<readonly RiftboundCatalogCard[]>([]);

  readonly ownedByName = computed(() =>
    this.collectionService.buildOwnedByNameMap(this.catalog())
  );

  readonly marketByName = computed(() =>
    this.collectionService.buildCheapestMarketMap(this.catalog())
  );

  readonly comparisonSummary = computed(() => {
    const dl = this.decklist();
    const ownedMap = this.ownedByName();
    const marketMap = this.marketByName();
    const requiredByName = new Map<string, number>();

    const add = (name: string, qty: number) => {
      const key = normalizeRiftboundCardName(name);
      requiredByName.set(key, (requiredByName.get(key) ?? 0) + qty);
    };

    add(dl.legend, 1);
    add(dl.champion, 1);
    for (const group of [dl.units, dl.spells, dl.gears, dl.battlefields, dl.runes, dl.sideboard]) {
      for (const c of group) add(c.name, c.quantity);
    }

    let totalCopies = 0;
    let ownedCopies = 0;
    let missingCostEur = 0;
    for (const [key, req] of requiredByName.entries()) {
      totalCopies += req;
      const owned = Math.min(req, ownedMap.get(key) ?? 0);
      ownedCopies += owned;
      const missing = Math.max(0, req - owned);
      if (missing > 0) {
        const unitPrice = marketMap.get(key)?.priceEur;
        if (unitPrice) {
          missingCostEur += missing * unitPrice;
        }
      }
    }
    const missingCopies = Math.max(0, totalCopies - ownedCopies);
    const pct = totalCopies > 0 ? Math.round((ownedCopies / totalCopies) * 100) : 0;
    return {
      totalCopies,
      ownedCopies,
      missingCopies,
      pct,
      missingCostEur: Math.round(missingCostEur * 100) / 100
    };
  });

  readonly mainDeckCount = computed(() => {
    const dl = this.decklist();
    return this.sumCards(dl.units) + this.sumCards(dl.spells) + this.sumCards(dl.gears);
  });

  readonly leaderCards = computed<VisualCardEntry[]>(() => {
    const dl = this.decklist();
    return [
      { name: dl.legend, quantity: 1, tag: 'Legend', image: this.cardImages.getCardImage(dl.legend) },
      { name: dl.champion, quantity: 1, tag: 'Champion', image: this.cardImages.getCardImage(dl.champion) },
      ...dl.battlefields.map((c) => ({
        name: c.name,
        quantity: c.quantity,
        tag: 'Battlefield',
        image: this.cardImages.getCardImage(c.name)
      }))
    ];
  });

  readonly mainVisualCards = computed<VisualCardEntry[]>(() => {
    const dl = this.decklist();
    return [
      ...dl.units.map((c) => ({ name: c.name, quantity: c.quantity, tag: 'Unit', image: this.cardImages.getCardImage(c.name) })),
      ...dl.spells.map((c) => ({ name: c.name, quantity: c.quantity, tag: 'Spell', image: this.cardImages.getCardImage(c.name) })),
      ...dl.gears.map((c) => ({ name: c.name, quantity: c.quantity, tag: 'Gear', image: this.cardImages.getCardImage(c.name) }))
    ];
  });

  readonly runeVisualCards = computed<VisualCardEntry[]>(() =>
    this.decklist().runes.map((c) => ({
      name: c.name,
      quantity: c.quantity,
      image: this.cardImages.getCardImage(c.name)
    }))
  );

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

  async toggleCompareCollection(): Promise<void> {
    if (this.compareMode()) {
      this.compareMode.set(false);
      return;
    }
    if (this.catalog().length === 0) {
      const mod = await import('../../core/data/riftbound-catalog.json');
      this.catalog.set((mod.default ?? mod) as unknown as readonly RiftboundCatalogCard[]);
    }
    this.compareMode.set(true);
  }

  getOwnedCount(cardName: string): number {
    return this.ownedByName().get(normalizeRiftboundCardName(cardName)) ?? 0;
  }

  isCardOwned(cardName: string, requiredQty: number): boolean {
    return this.getOwnedCount(cardName) >= requiredQty;
  }

  getMissingCost(cardName: string, requiredQty: number): number | null {
    const missing = Math.max(0, requiredQty - this.getOwnedCount(cardName));
    if (missing === 0) return null;
    const unitPrice = this.marketByName().get(normalizeRiftboundCardName(cardName))?.priceEur;
    return unitPrice ? Math.round(missing * unitPrice * 100) / 100 : null;
  }

  getCardmarketUrl(cardName: string): string {
    const info = this.marketByName().get(normalizeRiftboundCardName(cardName));
    if (info?.cmUrl) return info.cmUrl;
    return `https://www.cardmarket.com/en/Riftbound/Products/Search?searchString=${encodeURIComponent(cardName)}`;
  }

  openCard(cardName: string): void {
    this.cardImages.pinPreview(cardName);
  }

  sumCards(cards: DecklistCard[]): number {
    return cards.reduce((acc, c) => acc + c.quantity, 0);
  }

  copyDecklist(): void {
    const dl = this.decklist();
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;

    const formatGroup = (title: string, cards: DecklistCard[]) =>
      cards.length > 0 ? [`${title}:`, ...cards.map((c) => `${c.quantity} ${c.name}`), ''] : [];

    const text = [
      'Legend:',
      `1 ${dl.legend}`,
      '',
      'Champion:',
      `1 ${dl.champion}`,
      '',
      ...formatGroup('Units', dl.units),
      ...formatGroup('Spells', dl.spells),
      ...formatGroup('Gear', dl.gears),
      ...formatGroup('Battlefields', dl.battlefields),
      ...formatGroup('Runes', dl.runes),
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
