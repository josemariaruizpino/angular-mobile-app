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

  it('should link personal details and settings in the profile index', () => {
    const fixture = TestBed.createComponent(SettingsComponent);
    fixture.detectChanges();
    const links = (fixture.nativeElement as HTMLElement).querySelectorAll('.profile-index__link');
    expect(links.length).toBe(2);
  });

  it('should have a route for every section', () => {
    const paths = SETTINGS_ROUTES.map((route) => route.path);
    SETTINGS_SECTIONS.forEach((section) => expect(paths).toContain(section.path));
  });
});
