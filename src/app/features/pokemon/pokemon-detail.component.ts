import { ChangeDetectionStrategy, Component, OnDestroy, computed, effect, inject, input, linkedSignal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslationKey } from '../../core/data/translations';
import { BackLinkComponent } from '../../shared/components/back-link/back-link.component';
import { MatchupsComponent } from '../../shared/components/matchups/matchups.component';
import { CardPreviewHoverDirective, provideCardPreview } from '../../shared/components/matchups/card-preview';
import { PokemonService } from '../../core/services/pokemon.service';
import { PokemonCardImagesService } from '../../core/services/pokemon-card-images.service';
import { PokemonCardEntry } from '../../core/models/pokemon.model';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { PokemonDecklistComponent } from './pokemon-decklist.component';
import { PokemonCardPreviewComponent } from './pokemon-card-preview.component';
import { FavoriteButtonComponent } from '../../shared/components/favorite-button/favorite-button.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

type Section = 'matchups' | 'decklist' | 'tips' | 'maybeboard';

@Component({
  selector: 'app-pokemon-detail',
  standalone: true,
  imports: [
    RouterLink,
    BackLinkComponent,
    MatchupsComponent,
    CardPreviewHoverDirective,
    IconComponent,
    PokemonDecklistComponent,
    PokemonCardPreviewComponent,
    FavoriteButtonComponent,
    TranslatePipe
  ],
  templateUrl: './pokemon-detail.component.html',
  styleUrl: './pokemon-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    provideCardPreview(PokemonCardImagesService)
  ]
})
export class PokemonDetailComponent implements OnDestroy {
  private readonly pokemonService = inject(PokemonService);
  private readonly cardImages = inject(PokemonCardImagesService);

  readonly slug = input.required<string>();

  constructor() {
    effect(() => {
      this.slug();
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      }
    });
  }

  readonly activeSection = linkedSignal<string, Section>({
    source: this.slug,
    computation: () => 'decklist'
  });

  readonly deck = computed(() => this.pokemonService.getDeckBySlug(this.slug()));

  readonly totalCardCount = computed(() => {
    const dl = this.deck()?.decklist;
    if (!dl) return 0;
    return this.sumCards(dl.pokemon) + this.sumCards(dl.trainers) + this.sumCards(dl.energy);
  });

  sumCards(cards: PokemonCardEntry[] | undefined): number {
    if (!cards) return 0;
    return cards.reduce((acc, c) => acc + c.quantity, 0);
  }

  /** Solo las pestañas con contenido. */
  readonly tabs = computed<{ id: Section; labelKey: TranslationKey }[]>(() => {
    const deck = this.deck();
    const tabs: { id: Section; labelKey: TranslationKey; visible: boolean }[] = [
      { id: 'decklist', labelKey: 'riftbound.tabDeck', visible: !!deck?.decklist },
      { id: 'matchups', labelKey: 'riftbound.tabMatchups', visible: true },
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
