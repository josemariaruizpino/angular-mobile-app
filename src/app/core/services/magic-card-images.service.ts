import { Injectable, signal } from '@angular/core';
import MAGIC_CARD_IMAGES_RAW from '../data/magic-card-images.json';

export interface MagicCardImage {
  name: string;
  url: string;
  typeLine?: string;
  manaCost?: string;
}

export interface MagicCardPreviewState {
  name: string;
  image: MagicCardImage;
  x: number;
  y: number;
  pinned: boolean;
}

const IMAGE_MAP = MAGIC_CARD_IMAGES_RAW as Record<string, MagicCardImage>;

export function normalizeMagicCardKey(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

@Injectable({
  providedIn: 'root'
})
export class MagicCardImagesService {
  private readonly _preview = signal<MagicCardPreviewState | null>(null);
  readonly preview = this._preview.asReadonly();

  getCardImage(cardName: string): MagicCardImage | undefined {
    if (!cardName) return undefined;
    const key = normalizeMagicCardKey(cardName);
    if (IMAGE_MAP[key]) return IMAGE_MAP[key];
    if (cardName.includes('//')) {
      const frontKey = normalizeMagicCardKey(cardName.split('//')[0]);
      if (IMAGE_MAP[frontKey]) return IMAGE_MAP[frontKey];
    }
    return undefined;
  }

  showHover(cardName: string, x: number, y: number): void {
    const current = this._preview();
    if (current?.pinned) return;
    const image = this.getCardImage(cardName);
    if (!image) return;
    this._preview.set({ name: image.name || cardName, image, x, y, pinned: false });
  }

  moveHover(x: number, y: number): void {
    const current = this._preview();
    if (!current || current.pinned) return;
    this._preview.set({ ...current, x, y });
  }

  hideHover(): void {
    const current = this._preview();
    if (current && !current.pinned) {
      this._preview.set(null);
    }
  }

  pinPreview(cardName: string): void {
    const image = this.getCardImage(cardName);
    if (!image) return;
    this._preview.set({ name: image.name || cardName, image, x: 0, y: 0, pinned: true });
  }

  clear(): void {
    this._preview.set(null);
  }
}
