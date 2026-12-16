import { Injectable, signal } from '@angular/core';

const SIDEBAR_KEY = 'tcg-sidebar-collapsed';
const ONBOARDING_KEY = 'tcg-onboarding-seen';

/** Preferencias de interfaz. La barra lateral y el onboarding se recuerdan; el resto vive en memoria. */
@Injectable({ providedIn: 'root' })
export class PreferencesService {
  readonly notificationsEnabled = signal<boolean>(true);
  readonly animationsEnabled = signal<boolean>(true);
  readonly hapticFeedback = signal<boolean>(true);

  private readonly _sidebarCollapsed = signal<boolean | null>(this.readSidebarCollapsed());
  /** `null` mientras el usuario no haya elegido: manda el ancho de la pantalla. */
  readonly sidebarCollapsed = this._sidebarCollapsed.asReadonly();

  private readonly _onboardingSeen = signal<boolean>(this.read(ONBOARDING_KEY) === 'true');
  readonly onboardingSeen = this._onboardingSeen.asReadonly();

  markOnboardingSeen(): void {
    this._onboardingSeen.set(true);
    this.write(ONBOARDING_KEY, 'true');
  }

  setSidebarCollapsed(collapsed: boolean): void {
    this._sidebarCollapsed.set(collapsed);
    this.write(SIDEBAR_KEY, String(collapsed));
  }

  private readSidebarCollapsed(): boolean | null {
    const stored = this.read(SIDEBAR_KEY);
    return stored === null ? null : stored === 'true';
  }

  private read(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  private write(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch {
      // sin almacenamiento disponible la elección dura lo que la sesión
    }
  }
}
