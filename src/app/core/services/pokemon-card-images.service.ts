import { Injectable, signal } from '@angular/core';
import cardImagesData from '../data/pokemon-card-images.json';

export interface PokemonCardImage {
  name?: string;
  url: string;
  orientation: 'portrait' | 'landscape';
}

export interface ActivePokemonCardPreview {
  name: string;
  image: PokemonCardImage;
  x: number;
  y: number;
  pinned: boolean;
}

const CARD_IMAGE_MAP = cardImagesData as Record<string, PokemonCardImage>;

@Injectable({
  providedIn: 'root'
})
export class PokemonCardImagesService {
  private readonly _activePreview = signal<ActivePokemonCardPreview | null>(null);
  readonly activePreview = this._activePreview.asReadonly();

  normalizeKey(cardName: string): string {
    return cardName
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '');
  }

  getCardImage(cardName: string): PokemonCardImage | undefined {
    const key = this.normalizeKey(cardName);
    return CARD_IMAGE_MAP[key];
  }

  showHover(cardName: string, clientX: number, clientY: number): void {
    const current = this._activePreview();
    if (current?.pinned) return;

    const image = this.getCardImage(cardName);
    if (!image) return;

    this._activePreview.set({
      name: cardName,
      image,
      x: clientX,
      y: clientY,
      pinned: false
    });
  }

  updatePosition(clientX: number, clientY: number): void {
    const current = this._activePreview();
    if (!current || current.pinned) return;

    this._activePreview.set({
      ...current,
      x: clientX,
      y: clientY
    });
  }

  hideHover(): void {
    const current = this._activePreview();
    if (current && !current.pinned) {
      this._activePreview.set(null);
    }
  }

  pinPreview(cardName: string): void {
    const image = this.getCardImage(cardName);
    if (!image) return;

    this._activePreview.set({
      name: cardName,
      image,
      x: 0,
      y: 0,
      pinned: true
    });
  }

  clear(): void {
    this._activePreview.set(null);
  }
}
