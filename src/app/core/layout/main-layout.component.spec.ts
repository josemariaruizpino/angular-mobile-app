import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { MainLayoutComponent } from './main-layout.component';

@Component({ standalone: true, template: '' })
class BlankComponent {}

describe('MainLayoutComponent', () => {
  let fixture: ComponentFixture<MainLayoutComponent>;

  const visit = async (url: string): Promise<HTMLElement> => {
    await TestBed.inject(Router).navigateByUrl(url);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MainLayoutComponent],
      providers: [
        provideRouter([
          { path: 'magic', component: BlankComponent },
          {
            path: 'settings',
            data: { hideGames: true },
            children: [{ path: 'account', component: BlankComponent }]
          }
        ])
      ]
    }).compileComponents();
    fixture = TestBed.createComponent(MainLayoutComponent);
  });

  it('shows the games sidebar on game pages', async () => {
    const page = await visit('/magic');
    expect(page.querySelector('app-games-sidebar')).not.toBeNull();
  });

  it('hides the games sidebar across settings', async () => {
    const page = await visit('/settings/account');
    expect(page.querySelector('app-games-sidebar')).toBeNull();
  });
});
