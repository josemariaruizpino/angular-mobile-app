import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  signal,
  viewChild
} from '@angular/core';
import { Router } from '@angular/router';
import { GAMES } from '../../core/data/games';
import { TranslationKey } from '../../core/data/translations';
import { LanguageService } from '../../core/services/language.service';
import { PreferencesService } from '../../core/services/preferences.service';
import { BrandMarkComponent } from '../../shared/components/brand-mark/brand-mark.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

interface Slide {
  id: 'meta' | 'sideboard' | 'lists' | 'collection';
  titleKey: TranslationKey;
  textKey: TranslationKey;
}

/** Presentación de la primera visita: cuatro pasos deslizables que acaban en /welcome. */
@Component({
  selector: 'app-onboarding',
  standalone: true,
  imports: [BrandMarkComponent, IconComponent, TranslatePipe],
  templateUrl: './onboarding.component.html',
  styleUrl: './onboarding.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class OnboardingComponent {
  protected readonly languageService = inject(LanguageService);
  private readonly preferences = inject(PreferencesService);
  private readonly router = inject(Router);
  private readonly track = viewChild.required<ElementRef<HTMLElement>>('track');

  protected readonly games = GAMES;
  protected readonly slides: readonly Slide[] = [
    { id: 'meta', titleKey: 'onboarding.title1', textKey: 'onboarding.text1' },
    { id: 'sideboard', titleKey: 'onboarding.title2', textKey: 'onboarding.text2' },
    { id: 'lists', titleKey: 'onboarding.title3', textKey: 'onboarding.text3' },
    { id: 'collection', titleKey: 'onboarding.title4', textKey: 'onboarding.text4' }
  ];
  /** Ejemplos decorativos de las pantallas de la app. */
  protected readonly metaSample = [
    { game: GAMES[0], deck: 'Blue Terror', share: 8 },
    { game: GAMES[1], deck: 'Kai’Sa', share: 15 },
    { game: GAMES[4], deck: 'Dragapult ex', share: 33 }
  ];
  /** Paso 1: un personaje conocido de cada juego (índice en GAMES). */
  protected readonly heroCards = [
    { game: 1, url: 'https://static.dotgg.gg/riftbound/cards/OGN-076.webp' }, // Yasuo
    { game: 3, url: 'https://api.lorcana.ravensburger.com/images/en/set10/23_a41c6f05dcf3ec6424b3b0fd1eba13b9aba199d1.jpg' }, // Mickey
    { game: 0, url: 'https://cards.scryfall.io/normal/front/6/4/64a5d494-efa1-446b-bebe-2ad36e154376.jpg' }, // Ugin
    { game: 2, url: 'https://static.dotgg.gg/cyberpunk/cards/wnc-003.webp' }, // Johnny Silverhand
    { game: 4, url: 'https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/TWM/TWM_130_R_EN_SM.png' } // Dragapult ex
  ];
  /** Pasos 2-4: personajes distintos a los del paso 1. */
  protected readonly art = {
    // Banquillo (Riftbound): Jhin sale, Ekko entra
    stitch: 'https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/8da724a842cf61cb24c3c02dd99adc93a9222e06-744x1039.png?accountingTag=RB&w=372&fm=webp&q=80',
    sheoldred: 'https://static.dotgg.gg/riftbound/cards/RAD-021.webp',
    ragavan: 'https://cards.scryfall.io/normal/front/a/9/a9738cda-adb1-47fb-9f4c-ecd930228c4d.jpg',
    judy: 'https://static.dotgg.gg/cyberpunk/cards/wnc-108.webp',
    maleficent: 'https://api.lorcana.ravensburger.com/images/en/set1/113_e2ea8e26356754aeef92582612bc084e642f91b1.jpg'
  };
  protected readonly binder = [
    'https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/075f83adf06b41c42c78addd11cfc73fbdb8aabb-744x1039.png?accountingTag=RB&w=372&fm=webp&q=80',
    'https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/TEF/TEF_123_R_EN_SM.png',
    'https://api.lorcana.ravensburger.com/images/en/set10/17_9a23d1c5002322039b67dfd18cba571473332bf9.jpg',
    'https://static.dotgg.gg/cyberpunk/cards/wnc-048.webp',
    'https://cards.scryfall.io/normal/front/4/a/4a1f905f-1d55-4d02-9d24-e58070793d3f.jpg'
  ];
  protected readonly swaps = {
    in: ['4× Hydroblast', '2× Annul'],
    out: ['4× Ponder', '2× Deem Inferior']
  };
  /** Paso 4: cuadrícula de cartas; la última es la que falta. */
  protected readonly collectionSlots = [
    { x: 42, y: 22, owned: true }, { x: 98, y: 22, owned: true }, { x: 154, y: 22, owned: true },
    { x: 42, y: 96, owned: true }, { x: 98, y: 96, owned: true }, { x: 154, y: 96, owned: false }
  ];
  protected readonly missingSample = ['1× Void Gate', '2× Frozen Fortress'];
  protected readonly listSample = ['4× Tolarian Terror', '4× Cryptic Serpent', '4× Counterspell'];

  protected readonly index = signal(0);
  protected readonly isLast = computed(() => this.index() === this.slides.length - 1);

  /** El gesto de deslizar es el desplazamiento nativo; aquí solo se anota el paso visible. */
  protected onScroll(): void {
    const el = this.track().nativeElement;
    if (el.clientWidth) {
      this.index.set(Math.round(el.scrollLeft / el.clientWidth));
    }
  }

  protected goTo(target: number): void {
    const next = Math.max(0, Math.min(target, this.slides.length - 1));
    const el = this.track().nativeElement;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.index.set(next);
    el.scrollTo({ left: next * el.clientWidth, behavior: reduced ? 'auto' : 'smooth' });
  }

  protected async finish(): Promise<void> {
    this.preferences.markOnboardingSeen();
    await this.router.navigate(['/welcome'], { replaceUrl: true });
  }
}
