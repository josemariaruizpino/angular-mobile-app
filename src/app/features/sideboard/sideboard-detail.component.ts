import { ChangeDetectionStrategy, Component, OnDestroy, computed, effect, inject, input, linkedSignal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslationKey } from '../../core/data/translations';
import { BackLinkComponent } from '../../shared/components/back-link/back-link.component';
import { MatchupsComponent } from '../../shared/components/matchups/matchups.component';
import { CARD_PREVIEW, CardPreview, CardPreviewHoverDirective } from '../../shared/components/matchups/card-preview';
import MAGIC_DECKLISTS_RAW from '../../core/data/magic-decklists.json';
import { MagicDecklist } from '../../core/models/sideboard.model';
import { MagicCardImagesService } from '../../core/services/magic-card-images.service';
import { SideboardService } from '../../core/services/sideboard.service';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { FavoriteButtonComponent } from '../../shared/components/favorite-button/favorite-button.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';
import { MagicDecklistComponent } from './magic-decklist.component';
import { MagicCardPreviewComponent } from './magic-card-preview.component';

const MAGIC_DECKLISTS = MAGIC_DECKLISTS_RAW as Record<string, MagicDecklist>;

type Section = 'matchups' | 'decklist' | 'tips' | 'maybeboard';

/** Símbolos de maná de Magic (Scryfall), por letra de color. */
const MANA_SYMBOLS: Partial<Record<string, { src: string; nameKey: TranslationKey }>> = {
  W: { src: 'images/mana/w.svg', nameKey: 'magic.manaW' },
  U: { src: 'images/mana/u.svg', nameKey: 'magic.manaU' },
  B: { src: 'images/mana/b.svg', nameKey: 'magic.manaB' },
  R: { src: 'images/mana/r.svg', nameKey: 'magic.manaR' },
  G: { src: 'images/mana/g.svg', nameKey: 'magic.manaG' }
};

@Component({
  selector: 'app-sideboard-detail',
  standalone: true,
  imports: [
    RouterLink,
    BackLinkComponent,
    MatchupsComponent,
    CardPreviewHoverDirective,
    IconComponent,
    FavoriteButtonComponent,
    MagicDecklistComponent,
    MagicCardPreviewComponent,
    TranslatePipe
  ],
  templateUrl: './sideboard-detail.component.html',
  styleUrl: './sideboard-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: CARD_PREVIEW,
      useFactory: (): CardPreview => {
        const images = inject(MagicCardImagesService);
        // Magic resuelve la imagen al pedirla: siempre hay vista previa.
        return {
          hasImage: () => true,
          show: (name, x, y) => images.showHover(name, x, y),
          move: (x, y) => images.moveHover(x, y),
          hide: () => images.hideHover(),
          pin: (name) => images.pinPreview(name)
        };
      }
    }
  ]
})
export class SideboardDetailComponent implements OnDestroy {
  readonly manaSymbols = MANA_SYMBOLS;
  private readonly sideboardService = inject(SideboardService);
  private readonly cardImages = inject(MagicCardImagesService);

  // Inyectado automáticamente desde el parámetro de la ruta (:slug)
  readonly slug = input.required<string>();

  constructor() {
    effect(() => {
      // Al cargar o cambiar de mazo, hacer scroll a la parte superior de la pantalla
      this.slug();
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      }
    });
  }


  readonly activeSection = linkedSignal<string, Section>({
    source: this.slug,
    computation: () => 'matchups'
  });

  // Datos reactivos del mazo
  readonly deck = computed(() => this.sideboardService.getDeckBySlug(this.slug()));
  readonly decklist = computed<MagicDecklist | undefined>(() => MAGIC_DECKLISTS[this.slug()]);
  readonly mainDeckCount = computed(() => {
    const dl = this.decklist();
    if (!dl) return 0;
    const sum = (arr: { quantity: number }[]) => arr.reduce((a, c) => a + c.quantity, 0);
    return (
      sum(dl.creatures) +
      sum(dl.planeswalkers) +
      sum(dl.instants) +
      sum(dl.sorceries) +
      sum(dl.artifacts) +
      sum(dl.enchantments) +
      sum(dl.lands)
    );
  });

  /** Solo las pestañas con contenido. */
  readonly tabs = computed<{ id: Section; labelKey: TranslationKey }[]>(() => {
    const deck = this.deck();
    const tabs: { id: Section; labelKey: TranslationKey; visible: boolean }[] = [
      { id: 'matchups', labelKey: 'riftbound.tabMatchups', visible: true },
      { id: 'decklist', labelKey: 'riftbound.tabDeck', visible: !!this.decklist() },
      { id: 'tips', labelKey: 'riftbound.tabTips', visible: !!deck?.proTips?.length },
      { id: 'maybeboard', labelKey: 'riftbound.tabExtras', visible: !!deck?.maybeboard?.length }
    ];
    return tabs.filter((tab) => tab.visible);
  });

  setActiveSection(section: Section): void {
    this.cardImages.clear();
    this.activeSection.set(section);
  }

  ngOnDestroy(): void {
    this.cardImages.clear();
  }
}
