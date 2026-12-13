import { ChangeDetectionStrategy, Component, OnDestroy, computed, effect, inject, input, linkedSignal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslationKey } from '../../core/data/translations';
import { BackLinkComponent } from '../../shared/components/back-link/back-link.component';
import { MatchupsComponent } from '../../shared/components/matchups/matchups.component';
import { CardPreviewHoverDirective, provideCardPreview } from '../../shared/components/matchups/card-preview';
import { CyberpunkService } from '../../core/services/cyberpunk.service';
import { CyberpunkCardImagesService } from '../../core/services/cyberpunk-card-images.service';
import { CyberpunkCardEntry } from '../../core/models/cyberpunk.model';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { CyberpunkDecklistComponent } from './cyberpunk-decklist.component';
import { CyberpunkCardPreviewComponent } from './cyberpunk-card-preview.component';
import { FavoriteButtonComponent } from '../../shared/components/favorite-button/favorite-button.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

type Section = 'matchups' | 'decklist' | 'tips' | 'maybeboard';

@Component({
  selector: 'app-cyberpunk-detail',
  standalone: true,
  imports: [
    RouterLink,
    BackLinkComponent,
    MatchupsComponent,
    CardPreviewHoverDirective,
    IconComponent,
    CyberpunkDecklistComponent,
    CyberpunkCardPreviewComponent,
    FavoriteButtonComponent,
    TranslatePipe
  ],
  templateUrl: './cyberpunk-detail.component.html',
  styleUrl: './cyberpunk-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    provideCardPreview(CyberpunkCardImagesService)
  ]
})
export class CyberpunkDetailComponent implements OnDestroy {
  private readonly cyberpunkService = inject(CyberpunkService);
  private readonly cardImages = inject(CyberpunkCardImagesService);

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
    computation: () => 'matchups'
  });

  readonly deck = computed(() => this.cyberpunkService.getDeckBySlug(this.slug()));

  readonly mainDeckCount = computed(() => {
    const dl = this.deck()?.decklist;
    if (!dl) return 0;
    return this.sumCards(dl.units) + this.sumCards(dl.gears) + this.sumCards(dl.programs);
  });

  sumCards(cards: CyberpunkCardEntry[] | undefined): number {
    if (!cards) return 0;
    return cards.reduce((acc, c) => acc + c.quantity, 0);
  }

  /** Solo las pestañas con contenido. */
  readonly tabs = computed<{ id: Section; labelKey: TranslationKey }[]>(() => {
    const deck = this.deck();
    const tabs: { id: Section; labelKey: TranslationKey; visible: boolean }[] = [
      { id: 'matchups', labelKey: 'riftbound.tabMatchups', visible: true },
      { id: 'decklist', labelKey: 'riftbound.tabDeck', visible: !!deck?.decklist },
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
