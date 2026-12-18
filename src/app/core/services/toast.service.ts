import { Injectable, signal } from '@angular/core';
import { TranslationKey } from '../data/translations';

export type ToastTone = 'warning' | 'error' | 'info';

export interface ToastMessage {
  readonly id: number;
  readonly messageKey: TranslationKey;
  readonly tone: ToastTone;
  readonly params?: Record<string, string | number>;
}

@Injectable({
  providedIn: 'root'
})
export class ToastService {
  private readonly _current = signal<ToastMessage | null>(null);
  private timer: ReturnType<typeof setTimeout> | null = null;
  private nextId = 1;

  readonly current = this._current.asReadonly();

  show(
    messageKey: TranslationKey,
    tone: ToastTone = 'warning',
    durationMs = 5000,
    params?: Record<string, string | number>
  ): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }

    const id = this.nextId++;
    this._current.set({ id, messageKey, tone, params });

    this.timer = setTimeout(() => {
      if (this._current()?.id === id) {
        this._current.set(null);
      }
      this.timer = null;
    }, durationMs);
  }

  dismiss(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this._current.set(null);
  }
}
