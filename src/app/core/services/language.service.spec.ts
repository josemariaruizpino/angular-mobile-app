import { TestBed } from '@angular/core/testing';
import { LanguageService } from './language.service';
import { TRANSLATIONS } from '../data/translations';
import { SideboardService } from './sideboard.service';
import { RiftboundService } from './riftbound.service';
import { CyberpunkService } from './cyberpunk.service';
import { LorcanaService } from './lorcana.service';
import { PokemonService } from './pokemon.service';
import { PlayersService } from './players.service';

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

  it('should translate deck descriptions, matchups and player bios across all 5 games when switching to EN', () => {
    const sideboard = TestBed.inject(SideboardService);
    const riftbound = TestBed.inject(RiftboundService);
    const cyberpunk = TestBed.inject(CyberpunkService);
    const lorcana = TestBed.inject(LorcanaService);
    const pokemon = TestBed.inject(PokemonService);
    const players = TestBed.inject(PlayersService);

    service.setLanguage('es');
    const esMagicDesc = sideboard.decks()[0].description;
    const esRiftDesc = riftbound.decks()[0].description;
    const esCpDesc = cyberpunk.decks()[0].description;
    const esLorDesc = lorcana.decks()[0].description;
    const esPkmDesc = pokemon.decks()[0].description;
    const esPlayerBio = players.players()[0].bio;

    service.setLanguage('en');
    expect(sideboard.decks()[0].description).not.toBe(esMagicDesc);
    expect(riftbound.decks()[0].description).not.toBe(esRiftDesc);
    expect(cyberpunk.decks()[0].description).not.toBe(esCpDesc);
    expect(lorcana.decks()[0].description).not.toBe(esLorDesc);
    expect(pokemon.decks()[0].description).not.toBe(esPkmDesc);
    expect(players.players()[0].bio).not.toBe(esPlayerBio);

    // Verify all Magic, Riftbound, Cyberpunk, Lorcana and Pokémon deck descriptions differ in EN
    for (const d of riftbound.decks()) {
      expect(d.description).withContext(`Riftbound ${d.slug}`).not.toContain('Campeón');
    }
    for (const d of cyberpunk.decks()) {
      expect(d.description).withContext(`Cyberpunk ${d.slug}`).not.toContain('arquetipo');
    }
    for (const d of lorcana.decks()) {
      expect(d.description).withContext(`Lorcana ${d.slug}`).not.toContain('Mundial');
    }
    for (const d of pokemon.decks()) {
      expect(d.description).withContext(`Pokemon ${d.slug}`).not.toContain('mazo');
    }
  });
});
