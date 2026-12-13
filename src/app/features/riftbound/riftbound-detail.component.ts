import { ChangeDetectionStrategy, Component, OnDestroy, computed, effect, inject, input, linkedSignal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslationKey } from '../../core/data/translations';
import { RiftboundService } from '../../core/services/riftbound.service';
import { RiftboundCardImagesService } from '../../core/services/riftbound-card-images.service';
import { BackLinkComponent } from '../../shared/components/back-link/back-link.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { FavoriteButtonComponent } from '../../shared/components/favorite-button/favorite-button.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';
import { RiftboundDecklistComponent } from './riftbound-decklist.component';
import { MatchupsComponent } from '../../shared/components/matchups/matchups.component';
import { CardPreviewHoverDirective, provideCardPreview } from '../../shared/components/matchups/card-preview';
import { RiftboundCardPreviewComponent } from './riftbound-card-preview.component';
import { splitDeckName } from '../../shared/components/matchups/deck-name';

type Section = 'matchups' | 'decklist' | 'tips' | 'maybeboard';

@Component({
  selector: 'app-riftbound-detail',
  standalone: true,
  imports: [
    RouterLink,
    BackLinkComponent,
    IconComponent,
    FavoriteButtonComponent,
    TranslatePipe,
    RiftboundDecklistComponent,
    MatchupsComponent,
    CardPreviewHoverDirective,
    RiftboundCardPreviewComponent
  ],
  templateUrl: './riftbound-detail.component.html',
  styleUrl: './riftbound-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [provideCardPreview(RiftboundCardImagesService)]
})
export class RiftboundDetailComponent implements OnDestroy {
  private readonly riftboundService = inject(RiftboundService);
  private readonly cardImages = inject(RiftboundCardImagesService);

  readonly slug = input.required<string>();

  readonly deck = computed(() => this.riftboundService.getDeckBySlug(this.slug()));
  readonly legendName = computed(() => splitDeckName(this.deck()?.name ?? ''));
  readonly activeSection = linkedSignal<string, Section>({
    source: this.slug,
    computation: () => 'matchups'
  });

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

  constructor() {
    effect(() => {
      this.slug();
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      }
    });
  }

  setActiveSection(section: Section): void {
    this.cardImages.clear();
    this.activeSection.set(section);
  }

  ngOnDestroy(): void {
    this.cardImages.clear();
  }
}
