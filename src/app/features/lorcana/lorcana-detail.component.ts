import { ChangeDetectionStrategy, Component, OnDestroy, computed, effect, inject, input, linkedSignal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslationKey } from '../../core/data/translations';
import { BackLinkComponent } from '../../shared/components/back-link/back-link.component';
import { MatchupsComponent } from '../../shared/components/matchups/matchups.component';
import { CardPreviewHoverDirective, provideCardPreview } from '../../shared/components/matchups/card-preview';
import { LorcanaService } from '../../core/services/lorcana.service';
import { LorcanaCardImagesService } from '../../core/services/lorcana-card-images.service';
import { LorcanaCardEntry } from '../../core/models/lorcana.model';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { LorcanaDecklistComponent } from './lorcana-decklist.component';
import { LorcanaCardPreviewComponent } from './lorcana-card-preview.component';
import { FavoriteButtonComponent } from '../../shared/components/favorite-button/favorite-button.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

type Section = 'matchups' | 'decklist' | 'tips' | 'maybeboard';

@Component({
  selector: 'app-lorcana-detail',
  standalone: true,
  imports: [
    RouterLink,
    BackLinkComponent,
    MatchupsComponent,
    CardPreviewHoverDirective,
    IconComponent,
    LorcanaDecklistComponent,
    LorcanaCardPreviewComponent,
    FavoriteButtonComponent,
    TranslatePipe
  ],
  templateUrl: './lorcana-detail.component.html',
  styleUrl: './lorcana-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    provideCardPreview(LorcanaCardImagesService)
  ]
})
export class LorcanaDetailComponent implements OnDestroy {
  private readonly lorcanaService = inject(LorcanaService);
  private readonly cardImages = inject(LorcanaCardImagesService);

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

  readonly deck = computed(() => this.lorcanaService.getDeckBySlug(this.slug()));

  readonly totalCardCount = computed(() => {
    const dl = this.deck()?.decklist;
    if (!dl) return 0;
    return (
      this.sumCards(dl.characters) +
      this.sumCards(dl.actions) +
      this.sumCards(dl.items) +
      this.sumCards(dl.locations)
    );
  });

  sumCards(cards: LorcanaCardEntry[] | undefined): number {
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
