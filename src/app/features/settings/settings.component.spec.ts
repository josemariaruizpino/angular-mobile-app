import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SettingsComponent } from './settings.component';
import { SETTINGS_SECTIONS } from './settings-sections';
import { SETTINGS_ROUTES } from './settings.routes';

describe('SettingsComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SettingsComponent],
      providers: [provideRouter([])]
    }).compileComponents();
  });

  it('should link every section in the side menu', () => {
    const fixture = TestBed.createComponent(SettingsComponent);
    fixture.detectChanges();
    const links = (fixture.nativeElement as HTMLElement).querySelectorAll('.settings-nav__link');
    expect(links.length).toBe(SETTINGS_SECTIONS.length);
  });

  it('should have a route for every section', () => {
    const paths = SETTINGS_ROUTES.map((route) => route.path);
    SETTINGS_SECTIONS.forEach((section) => expect(paths).toContain(section.path));
  });
});
