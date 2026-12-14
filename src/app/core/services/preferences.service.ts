import { Injectable, signal } from '@angular/core';

const SIDEBAR_KEY = 'tcg-sidebar-collapsed';

/** Preferencias de interfaz. Salvo la barra lateral, viven en memoria mientras la app está abierta. */
@Injectable({ providedIn: 'root' })
export class PreferencesService {
  readonly notificationsEnabled = signal<boolean>(true);
  readonly animationsEnabled = signal<boolean>(true);
  readonly hapticFeedback = signal<boolean>(true);

  private readonly _sidebarCollapsed = signal<boolean | null>(this.readSidebarCollapsed());
  /** `null` mientras el usuario no haya elegido: manda el ancho de la pantalla. */
  readonly sidebarCollapsed = this._sidebarCollapsed.asReadonly();

  setSidebarCollapsed(collapsed: boolean): void {
    this._sidebarCollapsed.set(collapsed);
    try {
      localStorage.setItem(SIDEBAR_KEY, String(collapsed));
    } catch {
      // sin almacenamiento disponible la elección dura lo que la sesión
    }
  }

  private readSidebarCollapsed(): boolean | null {
    try {
      const stored = localStorage.getItem(SIDEBAR_KEY);
      return stored === null ? null : stored === 'true';
    } catch {
      return null;
    }
  }
}
