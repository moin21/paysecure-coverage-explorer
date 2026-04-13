import XLSX from 'xlsx';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Load region-map.json and return the mapping object.
 */
export function loadRegionMap() {
  const mapPath = path.resolve(__dirname, '../config/region-map.json');
  return JSON.parse(readFileSync(mapPath, 'utf-8'));
}

/**
 * Normalize a payment method string to a canonical form.
 */
export function normalizeMethod(raw) {
  if (!raw) return null;
  return raw
    .trim()
    .replace(/\s+/g, ' ')           // collapse whitespace
    .replace(/\u00A0/g, ' ');       // replace non-breaking spaces
}

/**
 * Normalize status string.
 */
export function normalizeStatus(raw) {
  if (!raw) return null;
  const s = raw.trim().toLowerCase();
  if (s === 'live') return 'Live';
  if (s === 'ready to go live') return 'Ready to go Live';
  return null; // not a valid public status
}

/**
 * Resolve a region string to ISO country codes using the region map.
 * Returns an array of ISO 3166-1 alpha-2 codes, or ["*"] for Global.
 */
export function resolveCountries(region, regionMap) {
  if (!region) return [];
  const trimmed = region.trim();
  if (regionMap[trimmed]) return regionMap[trimmed];

  // Try without newlines (the Excel data has \n in some region names)
  const normalized = trimmed.replace(/\n/g, '\n');
  if (regionMap[normalized]) return regionMap[normalized];

  return [];
}

/**
 * Parse the Excel file and return normalized rows ready for DB insertion.
 * Filters: only rows where status is Live/Ready to go Live AND tested = Yes.
 */
export function parseExcelFile(filePath) {
  const regionMap = loadRegionMap();
  const workbook = XLSX.readFile(filePath);
  const sheet = workbook.Sheets['Live Integrations'];

  if (!sheet) {
    throw new Error('Sheet "Live Integrations" not found in workbook');
  }

  const rawRows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: null });
  const rows = [];

  // Find header row (row with "PSP Name")
  let headerIdx = -1;
  for (let i = 0; i < rawRows.length; i++) {
    const row = rawRows[i];
    if (row && row.some((cell) => cell && String(cell).trim() === 'PSP Name')) {
      headerIdx = i;
      break;
    }
  }

  if (headerIdx === -1) {
    throw new Error('Could not find header row with "PSP Name"');
  }

  const headers = rawRows[headerIdx].map((h) => (h ? String(h).trim() : ''));
  const pspIdx = headers.indexOf('PSP Name');
  const methodIdx = headers.indexOf('Payment Method');
  const regionIdx = headers.indexOf('Region');
  const statusIdx = headers.indexOf('Need live creds');
  const testedIdx = headers.indexOf('Tested');

  for (let i = headerIdx + 1; i < rawRows.length; i++) {
    const row = rawRows[i];
    if (!row) continue;

    const pspName = row[pspIdx] ? String(row[pspIdx]).trim() : null;
    const method = row[methodIdx] ? String(row[methodIdx]).trim() : null;
    const region = row[regionIdx] ? String(row[regionIdx]).trim() : null;
    const statusRaw = row[statusIdx] ? String(row[statusIdx]).trim() : null;
    const testedRaw = row[testedIdx] ? String(row[testedIdx]).trim() : null;

    if (!pspName || !method || !region) continue;

    // Filter: only Live or Ready to go Live
    const status = normalizeStatus(statusRaw);
    if (!status) continue;

    // Filter: only tested = Yes
    const tested = testedRaw && testedRaw.toLowerCase() === 'yes';
    if (!tested) continue;

    const countries = resolveCountries(region, regionMap);
    if (countries.length === 0) continue;

    // Split compound methods like "Cards, interac, PIX" into separate rows
    const methodParts = method.split(',').map((m) => normalizeMethod(m)).filter(Boolean);

    for (const normalizedMethod of methodParts) {
      rows.push({
        psp_name: pspName,
        payment_method: normalizedMethod,
        region,
        countries,
        status,
        tested: true,
      });
    }
  }

  return rows;
}
