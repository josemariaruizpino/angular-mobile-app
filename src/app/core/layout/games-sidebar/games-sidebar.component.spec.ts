import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { GamesSidebarComponent } from './games-sidebar.component';

describe('GamesSidebarComponent', () => {
  beforeEach(async () => {
    localStorage.removeItem('tcg-sidebar-collapsed');
    await TestBed.configureTestingModule({
      imports: [GamesSidebarComponent],
      providers: [provideRouter([])]
    }).compileComponents();
  });

  afterEach(() => localStorage.removeItem('tcg-sidebar-collapsed'));

  it('toggles between collapsed and expanded and remembers the choice', () => {
    const fixture = TestBed.createComponent(GamesSidebarComponent);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    const nav = page.querySelector('nav')!;
    const button = page.querySelector('button')!;
    const wasCollapsed = nav.classList.contains('games-sidebar--collapsed');

    button.click();
    fixture.detectChanges();

    expect(nav.classList.contains('games-sidebar--collapsed')).toBe(!wasCollapsed);
    expect(button.getAttribute('aria-expanded')).toBe(String(wasCollapsed));
    expect(localStorage.getItem('tcg-sidebar-collapsed')).toBe(String(!wasCollapsed));
  });
});
