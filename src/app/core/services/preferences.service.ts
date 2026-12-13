import { Injectable, signal } from '@angular/core';

/** Preferencias de interfaz. Viven en memoria mientras la app está abierta. */
@Injectable({ providedIn: 'root' })
export class PreferencesService {
  readonly notificationsEnabled = signal<boolean>(true);
  readonly animationsEnabled = signal<boolean>(true);
  readonly hapticFeedback = signal<boolean>(true);
}
