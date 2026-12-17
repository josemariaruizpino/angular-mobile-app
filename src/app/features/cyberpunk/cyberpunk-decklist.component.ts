import { ChangeDetectionStrategy, Component, computed, effect, inject, input, linkedSignal, signal } from '@angular/core';
import { CyberpunkCardEntry, CyberpunkDecklist } from '../../core/models/cyberpunk.model';
import { CyberpunkCardImagesService } from '../../core/services/cyberpunk-card-images.service';
import { DeckVersionOption, DeckViewComponent, DeckViewGroup } from '../../shared/components/deck-view/deck-view.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

interface CyberpunkDeckVariant {
  source: string;
  sourceUrl: string;
  event: string;
  decklist: CyberpunkDecklist;
}

type CyberpunkVariantsMap = Record<string, CyberpunkDeckVariant[]>;

let variantsCachePromise: Promise<CyberpunkVariantsMap> | null = null;

function loadCyberpunkVariants(): Promise<CyberpunkVariantsMap> {
  if (!variantsCachePromise) {
    variantsCachePromise = import('../../core/data/cyberpunk-decklist-variants.json')
      .then((m) => (m.default ?? m) as unknown as CyberpunkVariantsMap)
      .catch(() => ({}));
  }
  return variantsCachePromise;
}

@Component({
  selector: 'app-cyberpunk-decklist',
  standalone: true,
  imports: [DeckViewComponent, TranslatePipe],
  template: `
    <app-deck-view
      [heading]="'riftbound.decklistTitle' | t:{ name: deckTitle() }"
      [groups]="groups()"
      [copyText]="copyText()"
      [sourceUrl]="activeVersion().sourceUrl"
      [sourceName]="activeVersion().source || 'Ripperdeck'"
      [event]="activeVersion().event"
      [versionOptions]="versionOptions()"
      [selectedVersionIndex]="selectedVersionIndex()"
      (selectVersion)="onSelectVersion($event)"
    >
      Legends ({{ activeDecklist().legends.length }}) · Main Deck ({{ mainDeckCount() }}) · Sideboard ({{ sumCards(activeDecklist().sideboard) }})
    </app-deck-view>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CyberpunkDecklistComponent {
  private readonly cardImages = inject(CyberpunkCardImagesService);

  readonly slug = input.required<string>();
  readonly deckTitle = input.required<string>();
  readonly decklist = input.required<CyberpunkDecklist>();
  readonly decklistUrl = input<string | undefined>(undefined);
  readonly decklistSource = input<string | undefined>(undefined);

  private readonly extraVariants = signal<readonly CyberpunkDeckVariant[]>([]);

  readonly selectedVersionIndex = linkedSignal<string, number>({
    source: this.slug,
    computation: () => 0
  });

  constructor() {
    effect(() => {
      const currentSlug = this.slug();
      this.extraVariants.set([]);
      void loadCyberpunkVariants().then((all) => {
        if (this.slug() === currentSlug) {
          this.extraVariants.set(all[currentSlug] ?? []);
        }
      });
    });
  }

  readonly allVersions = computed<readonly CyberpunkDeckVariant[]>(() => [
    {
      source: this.decklistSource() || 'Ripperdeck',
      sourceUrl: this.decklistUrl() || '',
      event: 'Ripperdeck Meta Consensus · Night City',
      decklist: this.decklist()
    },
    ...this.extraVariants()
  ]);

  readonly activeVersion = computed<CyberpunkDeckVariant>(
    () => this.allVersions()[this.selectedVersionIndex()] ?? this.allVersions()[0]
  );

  readonly activeDecklist = computed<CyberpunkDecklist>(() => this.activeVersion().decklist);

  readonly versionOptions = computed<readonly DeckVersionOption[]>(() =>
    this.allVersions().map((v, index) => ({
      event: v.event,
      mainCount: this.countMain(v.decklist),
      sideCount: this.sumCards(v.decklist.sideboard),
      isPrimary: index === 0
    }))
  );

  readonly mainDeckCount = computed(() => this.countMain(this.activeDecklist()));

  readonly groups = computed<DeckViewGroup[]>(() => {
    const dl = this.activeDecklist();
    return [
      this.group('legends', { titleKey: 'cyberpunk.groupCrew' }, dl.legends.map((name) => ({ name, quantity: 1 })), () => 'Legend'),
      this.group('units', { title: 'Units' }, dl.units),
      this.group('gears', { title: 'Gear / Cyberware' }, dl.gears),
      this.group('programs', { title: 'Programs / Quickhacks' }, dl.programs),
      this.group('sideboard', { titleKey: 'cyberpunk.groupSideboard' }, dl.sideboard)
    ].filter((group) => group.entries.length > 0);
  });

  onSelectVersion(index: number): void {
    this.selectedVersionIndex.set(index);
  }

  private countMain(dl: CyberpunkDecklist): number {
    return this.sumCards(dl.units) + this.sumCards(dl.gears) + this.sumCards(dl.programs);
  }

  private group(
    id: string,
    title: Pick<DeckViewGroup, 'title' | 'titleKey'>,
    cards: readonly CyberpunkCardEntry[],
    tag?: (card: CyberpunkCardEntry) => string | undefined
  ): DeckViewGroup {
    return {
      id,
      ...title,
      copies: cards.reduce((total, card) => total + card.quantity, 0),
      entries: cards.map((card) => ({
        name: card.name,
        quantity: card.quantity,
        tag: tag?.(card),
        image: this.cardImages.getCardImage(card.name)
      }))
    };
  }

  readonly copyText = computed(() => {
    const dl = this.activeDecklist();
    const formatGroup = (title: string, cards: CyberpunkCardEntry[]) =>
      cards.length > 0 ? [`${title}:`, ...cards.map((c) => `${c.quantity} ${c.name}`), ''] : [];

    return [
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
  });

  sumCards(cards: CyberpunkCardEntry[]): number {
    return cards.reduce((acc, c) => acc + c.quantity, 0);
  }
}
