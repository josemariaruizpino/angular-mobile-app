import { parseMagicCollectionCsv } from './magic-csv-import';

describe('parseMagicCollectionCsv', () => {
  it('should parse ManaBox CSV format and aggregate duplicate printings', () => {
    const csv = [
      'Name,Set code,Set name,Collector number,Foil,Rarity,Quantity,ManaBox ID,Scryfall ID,Purchase price,Condition',
      'Lightning Bolt,FDN,Foundations,192,normal,uncommon,2,1001,scry-1,0.50,near_mint',
      'Lightning Bolt,FDN,Foundations,192,normal,uncommon,1,1001,scry-1,0.40,lightly_played',
      'Lightning Bolt,FDN,Foundations,192,foil,uncommon,1,1001,scry-1,2.00,near_mint',
      '"Sakashima, of a Thousand Faces",CMR,Commander Legends,89,etched,mythic,1,1002,scry-2,20.00,near_mint'
    ].join('\n');

    const res = parseMagicCollectionCsv(csv);
    expect(res.detectedFormat).toBe('manabox');
    expect(res.rows.length).toBe(2);

    const bolt = res.rows.find((r) => r.id === 'FDN-192');
    expect(bolt?.normal).toBe(3);
    expect(bolt?.foil).toBe(1);
    expect(bolt?.scryfallId).toBe('scry-1');

    const sakashima = res.rows.find((r) => r.id === 'CMR-89');
    expect(sakashima?.name).toBe('Sakashima, of a Thousand Faces');
    expect(sakashima?.foil).toBe(1);
    expect(sakashima?.normal).toBe(0);
  });

  it('should parse Moxfield CSV format', () => {
    const csv = [
      'Count,Tradelist Count,Name,Edition,Condition,Language,Foil,Tags,Last Modified,Collector Number',
      '4,0,Counterspell,mh2,Near Mint,English,,,2026-01-01,267',
      '1,0,Ragavan,mh2,Near Mint,English,foil,,2026-01-01,138'
    ].join('\n');

    const res = parseMagicCollectionCsv(csv);
    expect(res.detectedFormat).toBe('moxfield');
    expect(res.rows.length).toBe(2);
    expect(res.rows[0].id).toBe('MH2-267');
    expect(res.rows[0].normal).toBe(4);
    expect(res.rows[1].id).toBe('MH2-138');
    expect(res.rows[1].foil).toBe(1);
  });

  it('should parse TCG WORLD exported CSV format', () => {
    const csv = [
      'ID,Name,Set,Rarity,Normal,Foil,EstValueEUR',
      'FDN-192,"Lightning Bolt","Foundations",Uncommon,3,1,3.50'
    ].join('\n');

    const res = parseMagicCollectionCsv(csv);
    expect(res.detectedFormat).toBe('tcgworld');
    expect(res.rows.length).toBe(1);
    expect(res.rows[0].id).toBe('FDN-192');
    expect(res.rows[0].normal).toBe(3);
    expect(res.rows[0].foil).toBe(1);
  });
});
