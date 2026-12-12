import { TestBed } from '@angular/core/testing';
import { LanguageService } from './language.service';
import { TRANSLATIONS } from '../data/translations';

describe('LanguageService', () => {
  let service: LanguageService;

  beforeEach(() => {
    localStorage.removeItem('app_language');
    TestBed.configureTestingModule({});
    service = TestBed.inject(LanguageService);
  });

  it('should switch between Spanish and English and translate keys with interpolation', () => {
    service.setLanguage('es');
    expect(service.lang()).toBe('es');
    expect(service.translate('games.title')).toBe('Elige tu juego');
    expect(service.translate('common.decksCount', { count: 14 })).toBe('14 mazos');

    service.setLanguage('en');
    expect(service.lang()).toBe('en');
    expect(service.isEnglish()).toBeTrue();
    expect(service.translate('games.title')).toBe('Choose your game');
    expect(service.translate('common.decksCount', { count: 14 })).toBe('14 decks');
  });

  it('should toggle language back and forth', () => {
    service.setLanguage('es');
    service.toggleLanguage();
    expect(service.lang()).toBe('en');
    service.toggleLanguage();
    expect(service.lang()).toBe('es');
  });

  it('should have complete key parity between ES and EN dictionaries', () => {
    const esKeys = Object.keys(TRANSLATIONS.es).sort();
    const enKeys = Object.keys(TRANSLATIONS.en).sort();
    expect(enKeys).toEqual(esKeys);
  });
});
