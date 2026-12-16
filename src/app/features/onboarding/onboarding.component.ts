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
import { DeckEventComponent } from '../../shared/components/deck-event/deck-event.component';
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
  imports: [BrandMarkComponent, DeckEventComponent, IconComponent, TranslatePipe],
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
  protected readonly swaps = {
    in: ['4× Hydroblast', '2× Annul'],
    out: ['4× Ponder', '2× Deem Inferior']
  };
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
