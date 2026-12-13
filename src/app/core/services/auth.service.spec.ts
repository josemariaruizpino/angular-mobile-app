import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(() => {
    localStorage.removeItem('fdp_guest_mode');
    TestBed.configureTestingModule({});
    service = TestBed.inject(AuthService);
  });

  afterEach(() => {
    localStorage.removeItem('fdp_guest_mode');
  });

  it('should start unauthenticated and not in guest mode by default', () => {
    expect(service.user()).toBeNull();
    expect(service.isAuthenticated()).toBeFalse();
    expect(service.isGuest()).toBeFalse();
    expect(service.hasEnteredApp()).toBeFalse();
  });

  it('should detect valid Firebase configuration', () => {
    expect(service.isConfigured()).toBeTrue();
  });

  it('should persist guest mode and allow entering the app', () => {
    service.continueAsGuest();
    expect(service.isGuest()).toBeTrue();
    expect(service.hasEnteredApp()).toBeTrue();
    expect(localStorage.getItem('fdp_guest_mode')).toBe('1');
  });

  it('should clear guest mode on signOut and clearLocalData', async () => {
    service.continueAsGuest();
    expect(service.hasEnteredApp()).toBeTrue();

    await service.signOut();
    expect(service.isGuest()).toBeFalse();
    expect(service.hasEnteredApp()).toBeFalse();
    expect(localStorage.getItem('fdp_guest_mode')).toBeNull();

    service.continueAsGuest();
    service.clearLocalData();
    expect(service.isGuest()).toBeFalse();
    expect(localStorage.getItem('fdp_guest_mode')).toBeNull();
  });
});
