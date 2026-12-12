import { TestBed } from '@angular/core/testing';
import { RiftboundCardImagesService } from './riftbound-card-images.service';
import { RiftboundService } from './riftbound.service';

describe('RiftboundCardImagesService', () => {
  let service: RiftboundCardImagesService;
  let riftboundService: RiftboundService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(RiftboundCardImagesService);
    riftboundService = TestBed.inject(RiftboundService);
  });

  it('should resolve images for 100% of cards in all 21 Riftbound decklists including Riven', () => {
    const missing: string[] = [];
    for (const deck of riftboundService.decks()) {
      const dl = deck.decklist;
      if (!dl) continue;
      const names = [
        dl.legend,
        dl.champion,
        ...dl.units.map((c) => c.name),
        ...dl.spells.map((c) => c.name),
        ...dl.gears.map((c) => c.name),
        ...dl.battlefields.map((c) => c.name),
        ...dl.runes.map((c) => c.name),
        ...dl.sideboard.map((c) => c.name)
      ];
      for (const name of names) {
        if (!service.getCardImage(name)) {
          missing.push(`${deck.champion}: ${name}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  it('should resolve official Riot CDN card image URLs by name', () => {
    const img = service.getCardImage('Defiant Dance');
    expect(img).toBeDefined();
    expect(img?.url).toContain('cmsassets.rgpub.io');
    expect(img?.orientation).toBe('portrait');
  });

  it('should manage hover preview and pinned modal state', () => {
    expect(service.activePreview()).toBeNull();

    service.showHover('Defiant Dance', 120, 240);
    expect(service.activePreview()?.name).toBe('Defiant Dance');
    expect(service.activePreview()?.pinned).toBeFalse();

    service.updatePosition(200, 300);
    expect(service.activePreview()?.x).toBe(200);
    expect(service.activePreview()?.y).toBe(300);

    service.hideHover();
    expect(service.activePreview()).toBeNull();

    service.pinPreview('Defiant Dance');
    expect(service.activePreview()?.pinned).toBeTrue();

    // hideHover must not dismiss a pinned preview
    service.hideHover();
    expect(service.activePreview()?.pinned).toBeTrue();

    service.clear();
    expect(service.activePreview()).toBeNull();
  });
});
