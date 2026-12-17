import { TestBed } from '@angular/core/testing';
import { RiftboundCatalogCard } from '../models/collection.model';
import { CollectionService, normalizeRiftboundCardName } from './collection.service';

describe('CollectionService', () => {
  let service: CollectionService;

  const sampleCatalog: RiftboundCatalogCard[] = [
    {
      id: 'UNL-131',
      name: 'Abandon',
      set: 'Unleashed',
      setCode: 'UNL',
      domains: ['Chaos'],
      type: 'Spell',
      rarity: 'Uncommon',
      image: 'https://static.dotgg.gg/riftbound/cards/UNL-131.webp',
      priceEur: 0.5,
      foilPriceEur: 2.5,
      hasFoil: true
    },
    {
      id: 'OGN-001',
      name: 'Irelia',
      set: 'Origins',
      setCode: 'OGN',
      domains: ['Calm', 'Fury'],
      type: 'Legend',
      rarity: 'Epic',
      image: 'https://static.dotgg.gg/riftbound/cards/OGN-001.webp',
      priceEur: 10,
      foilPriceEur: 25,
      hasFoil: true
    }
  ];

  beforeEach(() => {
    localStorage.removeItem('fdp_collection_riftbound_guest');
    localStorage.removeItem('fdp_collection_magic_guest');
    localStorage.removeItem('fdp_collection_magic_custom_guest');
    TestBed.configureTestingModule({});
    service = TestBed.inject(CollectionService);
  });

  afterEach(() => {
    localStorage.removeItem('fdp_collection_riftbound_guest');
    localStorage.removeItem('fdp_collection_magic_guest');
    localStorage.removeItem('fdp_collection_magic_custom_guest');
  });

  it('should increment, decrement, and persist normal and foil quantities', () => {
    service.increment('UNL-131', 'normal');
    service.increment('UNL-131', 'normal');
    service.increment('UNL-131', 'foil');

    expect(service.getOwnership('UNL-131')).toEqual({ normal: 2, foil: 1 });
    expect(service.uniqueOwnedCount()).toBe(1);
    expect(service.totalCopiesCount()).toBe(3);
    expect(service.totalFoilCount()).toBe(1);

    const raw = localStorage.getItem('fdp_collection_riftbound_guest');
    expect(raw).toContain('UNL-131');

    service.decrement('UNL-131', 'normal');
    service.decrement('UNL-131', 'normal');
    service.decrement('UNL-131', 'foil');

    expect(service.getTotalOwned('UNL-131')).toBe(0);
    expect(service.uniqueOwnedCount()).toBe(0);
    expect(localStorage.getItem('fdp_collection_riftbound_guest')).toBeNull();
  });

  it('should compute estimated EUR value and export CSV', () => {
    service.setQuantity('UNL-131', 'normal', 2); // 1.00
    service.setQuantity('UNL-131', 'foil', 1);   // 2.50
    service.setQuantity('OGN-001', 'normal', 1); // 10.00

    expect(service.computeEstimatedValueEur(sampleCatalog)).toBe(13.5);

    const csv = service.exportCsv(sampleCatalog);
    expect(csv).toContain('ID,Name,Set,Rarity,Normal,Foil,EstValueEUR');
    expect(csv).toContain('UNL-131,"Abandon","Unleashed",Uncommon,2,1,3.50');
    expect(csv).toContain('OGN-001,"Irelia","Origins",Epic,1,0,10.00');
  });

  it('should aggregate owned copies by normalized card name across multiple printings', () => {
    const multiPrintCatalog: RiftboundCatalogCard[] = [
      ...sampleCatalog,
      {
        id: 'OGN-131',
        name: 'Abandon',
        set: 'Origins',
        setCode: 'OGN',
        domains: ['Chaos'],
        type: 'Spell',
        rarity: 'Uncommon',
        image: 'https://static.dotgg.gg/riftbound/cards/OGN-131.webp'
      }
    ];

    service.setQuantity('UNL-131', 'normal', 1);
    service.setQuantity('UNL-131', 'foil', 1);
    service.setQuantity('OGN-131', 'normal', 2);

    const byName = service.buildOwnedByNameMap(multiPrintCatalog);
    expect(byName.get(normalizeRiftboundCardName('Abandon'))).toBe(4);
    expect(byName.get(normalizeRiftboundCardName('Irelia'))).toBeUndefined();
  });

  it('should pick the cheapest Cardmarket EUR price and URL across printings', () => {
    const pricedCatalog: RiftboundCatalogCard[] = [
      {
        ...sampleCatalog[0],
        priceEur: 1.4,
        cmUrl: 'https://www.cardmarket.com/en/Riftbound/Products/Singles/Unleashed/Abandon'
      },
      {
        id: 'OGN-131',
        name: 'Abandon',
        set: 'Origins',
        setCode: 'OGN',
        domains: ['Chaos'],
        type: 'Spell',
        rarity: 'Uncommon',
        image: 'https://static.dotgg.gg/riftbound/cards/OGN-131.webp',
        priceEur: 0.56,
        cmUrl: 'https://www.cardmarket.com/en/Riftbound/Products/Singles/Origins/Abandon'
      }
    ];

    const market = service.buildCheapestMarketMap(pricedCatalog);
    const info = market.get(normalizeRiftboundCardName('Abandon'));
    expect(info?.priceEur).toBe(0.56);
    expect(info?.cmUrl).toBe('https://www.cardmarket.com/en/Riftbound/Products/Singles/Origins/Abandon');
  });

  it('should keep Riftbound and Magic collections separate and persist custom Magic cards', () => {
    service.increment('UNL-131', 'normal', 'riftbound');
    service.increment('FDN-192', 'normal', 'magic');
    service.increment('FDN-192', 'foil', 'magic');

    expect(service.getUniqueOwnedCount('riftbound')).toBe(1);
    expect(service.getUniqueOwnedCount('magic')).toBe(1);
    expect(service.getTotalCopiesCount('magic')).toBe(2);
    expect(service.getTotalFoilCount('magic')).toBe(1);
    expect(service.totalUniqueOwnedAllGames()).toBe(2);
    expect(localStorage.getItem('fdp_collection_magic_guest')).toContain('FDN-192');

    service.registerCustomCard('magic', {
      id: 'LEA-161',
      name: 'Lightning Bolt',
      set: 'Limited Edition Alpha',
      setCode: 'LEA',
      domains: ['Red'],
      type: 'Instant',
      rarity: 'Common',
      image: 'https://cards.scryfall.io/normal/front/l/e/lea-161.jpg',
      priceEur: 1.5,
      hasFoil: false
    });

    expect(service.getCustomCards('magic').length).toBe(1);
    expect(localStorage.getItem('fdp_collection_magic_custom_guest')).toContain('Lightning Bolt');
  });

  it('should aggregate Magic copies across editions and match double-faced cards by front face', () => {
    const magicCatalog: RiftboundCatalogCard[] = [
      {
        id: 'FDN-192',
        name: 'Lightning Bolt',
        set: 'Foundations',
        setCode: 'FDN',
        domains: ['Red'],
        type: 'Instant',
        rarity: 'Uncommon',
        image: 'https://cards.scryfall.io/normal/front/f/d/fdn-192.jpg',
        priceEur: 0.8
      },
      {
        id: 'LEA-161',
        name: 'Lightning Bolt',
        set: 'Limited Edition Alpha',
        setCode: 'LEA',
        domains: ['Red'],
        type: 'Instant',
        rarity: 'Common',
        image: 'https://cards.scryfall.io/normal/front/l/e/lea-161.jpg',
        priceEur: 250
      },
      {
        id: 'NEO-141',
        name: 'Fable of the Mirror-Breaker // Reflection of Kiki-Jiki',
        set: 'Kamigawa: Neon Dynasty',
        setCode: 'NEO',
        domains: ['Red'],
        type: 'Enchantment',
        rarity: 'Rare',
        image: 'https://cards.scryfall.io/normal/front/n/e/neo-141.jpg',
        priceEur: 18.5
      }
    ];

    service.setQuantity('FDN-192', 'normal', 2, 'magic');
    service.setQuantity('LEA-161', 'normal', 2, 'magic');
    service.setQuantity('NEO-141', 'foil', 1, 'magic');

    const byName = service.buildOwnedByNameMap(magicCatalog, 'magic');
    expect(byName.get(normalizeRiftboundCardName('Lightning Bolt'))).toBe(4);
    expect(byName.get(normalizeRiftboundCardName('Fable of the Mirror-Breaker'))).toBe(1);

    const market = service.buildCheapestMarketMap(magicCatalog, 'magic');
    const boltInfo = market.get(normalizeRiftboundCardName('Lightning Bolt'));
    expect(boltInfo?.priceEur).toBe(0.8);
    expect(boltInfo?.cmUrl).toContain('/en/Magic/');
    expect(market.get(normalizeRiftboundCardName('Fable of the Mirror-Breaker'))?.priceEur).toBe(18.5);
  });
});
