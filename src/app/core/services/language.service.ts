import { Injectable, computed, effect, signal } from '@angular/core';
import { AppLanguage, TRANSLATIONS, TranslationKey } from '../data/translations';

const STORAGE_KEY = 'app_language';

@Injectable({
  providedIn: 'root'
})
export class LanguageService {
  private readonly _lang = signal<AppLanguage>(this.loadInitialLanguage());

  readonly lang = this._lang.asReadonly();
  readonly isEnglish = computed(() => this._lang() === 'en');

  constructor() {
    effect(() => {
      const current = this._lang();
      if (typeof document !== 'undefined') {
        document.documentElement.lang = current;
      }
      if (typeof localStorage !== 'undefined') {
        try {
          localStorage.setItem(STORAGE_KEY, current);
        } catch {
          // ignore storage quota / private mode errors
        }
      }
    });
  }

  setLanguage(language: AppLanguage): void {
    this._lang.set(language);
  }

  toggleLanguage(): void {
    this._lang.update((curr) => (curr === 'es' ? 'en' : 'es'));
  }

  translate(key: TranslationKey, params?: Record<string, string | number>): string {
    const dict = TRANSLATIONS[this._lang()];
    let text: string = dict[key] ?? TRANSLATIONS.es[key] ?? key;

    if (params) {
      for (const [paramKey, paramValue] of Object.entries(params)) {
        text = text.replace(new RegExp(`\\{${paramKey}\\}`, 'g'), String(paramValue));
      }
    }
    return text;
  }

  private loadInitialLanguage(): AppLanguage {
    if (typeof localStorage !== 'undefined') {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved === 'es' || saved === 'en') {
          return saved;
        }
      } catch {
        // ignore
      }
    }
    if (typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('en')) {
      return 'en';
    }
    return 'es';
  }
}
