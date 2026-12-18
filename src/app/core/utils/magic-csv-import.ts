export interface ParsedMagicImportRow {
  /** Clave única temporal para agrupar filas duplicadas de la misma edición. */
  key: string;
  /** ID estilo SET-NUM cuando se dispone de set + collector number (ej. FDN-192). */
  id?: string;
  name: string;
  setCode?: string;
  setName?: string;
  collectorNumber?: string;
  scryfallId?: string;
  normal: number;
  foil: number;
}

export interface MagicCsvParseResult {
  rows: ParsedMagicImportRow[];
  skippedRows: number;
  detectedFormat: 'manabox' | 'moxfield' | 'archidekt' | 'tcgworld' | 'generic';
}

/** Parser RFC 4180 ligero que soporta comillas, comas internas, BOM y separador ',' o ';'. */
function parseCsvMatrix(rawText: string): string[][] {
  const cleaned = rawText.replace(/^\uFEFF/, '');
  const firstLine = cleaned.split(/\r?\n/, 1)[0] ?? '';
  const commaCount = (firstLine.match(/,/g) ?? []).length;
  const semiCount = (firstLine.match(/;/g) ?? []).length;
  const delimiter = semiCount > commaCount ? ';' : ',';

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (inQuotes) {
      if (ch === '"') {
        if (cleaned[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && cleaned[i + 1] === '\n') i++;
      row.push(cell.trim());
      if (row.some((v) => v.length > 0)) {
        rows.push(row);
      }
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  row.push(cell.trim());
  if (row.some((v) => v.length > 0)) {
    rows.push(row);
  }
  return rows;
}

function normalizeHeader(header: string): string {
  return header.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function findColumn(headers: string[], candidates: string[]): number {
  for (const c of candidates) {
    const idx = headers.indexOf(c);
    if (idx !== -1) return idx;
  }
  return -1;
}

function parseIntSafe(val: string | undefined): number {
  if (!val) return 0;
  const n = Number.parseInt(val.replace(/[^\d-]/g, ''), 10);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function isFoilFlag(val: string | undefined): boolean {
  if (!val) return false;
  const v = val.trim().toLowerCase();
  if (!v || v === 'normal' || v === 'nonfoil' || v === 'false' || v === '0' || v === 'no') {
    return false;
  }
  return v.includes('foil') || v.includes('etched') || v === 'true' || v === 'yes' || v === '1';
}

/**
 * Parsea un CSV de colección de Magic procedente de ManaBox, Moxfield, Archidekt,
 * Dragon Shield, Deckbox, TCGplayer o el propio exportador de TCG WORLD.
 */
export function parseMagicCollectionCsv(rawText: string): MagicCsvParseResult {
  const matrix = parseCsvMatrix(rawText);
  if (matrix.length < 2) {
    return { rows: [], skippedRows: 0, detectedFormat: 'generic' };
  }

  const headers = matrix[0].map(normalizeHeader);

  const nameCol = findColumn(headers, ['name', 'cardname', 'productname', 'card']);
  const idCol = findColumn(headers, ['id']);
  const setCodeCol = findColumn(headers, ['setcode', 'editioncode', 'edition', 'set']);
  const setNameCol = findColumn(headers, ['setname', 'editionname', 'expansion']);
  const numCol = findColumn(headers, ['collectornumber', 'cardnumber', 'number', 'cn']);
  const scryfallCol = findColumn(headers, ['scryfallid']);
  const normalCol = findColumn(headers, ['normal']);
  const foilCol = findColumn(headers, ['foil', 'finish', 'printing']);
  const qtyCol = findColumn(headers, ['quantity', 'count', 'totalquantity', 'qty']);

  let detectedFormat: MagicCsvParseResult['detectedFormat'] = 'generic';
  if (headers.includes('manaboxid')) {
    detectedFormat = 'manabox';
  } else if (headers.includes('tradelistcount')) {
    detectedFormat = 'moxfield';
  } else if (headers.includes('editioncode') && headers.includes('finish')) {
    detectedFormat = 'archidekt';
  } else if (idCol !== -1 && normalCol !== -1 && headers.includes('estvalueeur')) {
    detectedFormat = 'tcgworld';
  }

  // En TCG WORLD CSV, 'Foil' es una cantidad numérica y existe columna 'Normal'
  const isSplitQtyFormat = normalCol !== -1 && foilCol !== -1 && qtyCol === -1;

  if (nameCol === -1 && idCol === -1) {
    return { rows: [], skippedRows: matrix.length - 1, detectedFormat };
  }

  const grouped = new Map<string, ParsedMagicImportRow>();
  let skippedRows = 0;

  for (let i = 1; i < matrix.length; i++) {
    const cols = matrix[i];
    const name = (nameCol !== -1 ? cols[nameCol] : '')?.trim() ?? '';
    const rawId = (idCol !== -1 ? cols[idCol] : '')?.trim() ?? '';

    if (!name && !rawId) {
      skippedRows++;
      continue;
    }

    let setCode = (setCodeCol !== -1 ? cols[setCodeCol] : '')?.trim().toUpperCase() || undefined;
    const setName = (setNameCol !== -1 ? cols[setNameCol] : '')?.trim() || undefined;
    let collectorNumber = (numCol !== -1 ? cols[numCol] : '')?.trim() || undefined;
    const scryfallId = (scryfallCol !== -1 ? cols[scryfallCol] : '')?.trim() || undefined;

    // Si el CSV es de TCG WORLD (ID = "FDN-192"), derivar setCode y collectorNumber
    let id: string | undefined;
    if (rawId && /^[A-Z0-9]{2,6}-[A-Za-z0-9★]+$/i.test(rawId)) {
      id = rawId.toUpperCase();
      if (!setCode || !collectorNumber) {
        const dash = rawId.indexOf('-');
        setCode = setCode ?? rawId.slice(0, dash).toUpperCase();
        collectorNumber = collectorNumber ?? rawId.slice(dash + 1);
      }
    } else if (setCode && collectorNumber && setCode.length <= 6 && !setCode.includes(' ')) {
      id = `${setCode}-${collectorNumber}`;
    }

    let normal = 0;
    let foil = 0;
    if (isSplitQtyFormat) {
      normal = parseIntSafe(cols[normalCol]);
      foil = parseIntSafe(cols[foilCol]);
    } else {
      const qty = qtyCol !== -1 ? parseIntSafe(cols[qtyCol]) : 1;
      if (qty <= 0) {
        skippedRows++;
        continue;
      }
      const foilVal = foilCol !== -1 ? cols[foilCol] : '';
      if (isFoilFlag(foilVal)) {
        foil = qty;
      } else {
        normal = qty;
      }
    }

    if (normal === 0 && foil === 0) {
      skippedRows++;
      continue;
    }

    const key =
      id?.toUpperCase() ||
      scryfallId?.toLowerCase() ||
      `name:${name.toLowerCase()}`;

    const existing = grouped.get(key);
    if (existing) {
      existing.normal += normal;
      existing.foil += foil;
      if (!existing.scryfallId && scryfallId) existing.scryfallId = scryfallId;
      if (!existing.setName && setName) existing.setName = setName;
    } else {
      grouped.set(key, {
        key,
        id,
        name: name || id || 'Unknown Card',
        setCode,
        setName,
        collectorNumber,
        scryfallId,
        normal,
        foil
      });
    }
  }

  return {
    rows: Array.from(grouped.values()),
    skippedRows,
    detectedFormat
  };
}
