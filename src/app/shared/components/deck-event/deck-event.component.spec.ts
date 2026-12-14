import { TestBed } from '@angular/core/testing';
import { DeckEventComponent } from './deck-event.component';

describe('DeckEventComponent', () => {
  const details = (event: string) => {
    const fixture = TestBed.createComponent(DeckEventComponent);
    fixture.componentRef.setInput('event', event);
    return fixture.componentInstance.details();
  };

  it('separa el torneo, el resultado y el resto', () => {
    expect(details('Pauper Challenge 32 · #1 (9-0) · Luminati · 2026-11-30')).toEqual({
      name: 'Pauper Challenge 32',
      result: '#1 (9-0)',
      meta: 'Luminati · 2026-11-30'
    });
  });

  it('acepta un récord sin puesto y no confunde la fecha con un resultado', () => {
    expect(details('Pauper League · 5-0 · Raptor56 · 2026-12-10').result).toBe('5-0');
    expect(details('Pauper League · Raptor56 · 2026-12-10').result).toBeUndefined();
  });
});
