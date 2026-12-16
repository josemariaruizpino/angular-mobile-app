import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { PreferencesService } from '../../core/services/preferences.service';
import { OnboardingComponent } from './onboarding.component';

describe('OnboardingComponent', () => {
  beforeEach(() => {
    localStorage.removeItem('tcg-onboarding-seen');
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  afterEach(() => localStorage.removeItem('tcg-onboarding-seen'));

  const render = () => {
    const fixture = TestBed.createComponent(OnboardingComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const next = () => {
      el.querySelector<HTMLButtonElement>('.onboarding__next')!.click();
      fixture.detectChanges();
    };
    return { el, next };
  };

  it('avanza paso a paso y al final guarda que ya se ha visto', () => {
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    const { el, next } = render();

    next();
    next();
    next();
    expect(el.querySelector('.onboarding__skip')).toBeNull();
    expect(TestBed.inject(PreferencesService).onboardingSeen()).toBeFalse();

    next();
    expect(TestBed.inject(PreferencesService).onboardingSeen()).toBeTrue();
    expect(navigate).toHaveBeenCalledWith(['/welcome'], { replaceUrl: true });
  });

  it('permite saltárselo desde el primer paso', () => {
    spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    const { el } = render();

    el.querySelector<HTMLButtonElement>('.onboarding__skip')!.click();

    expect(TestBed.inject(PreferencesService).onboardingSeen()).toBeTrue();
  });
});
