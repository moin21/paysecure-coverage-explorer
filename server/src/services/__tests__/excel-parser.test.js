import { describe, test, expect } from '@jest/globals';
import {
  normalizeMethod,
  normalizeStatus,
  resolveCountries,
  loadRegionMap,
  parseExcelFile,
} from '../excel-parser.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

describe('normalizeMethod', () => {
  test('trims whitespace', () => {
    expect(normalizeMethod('  Cards  ')).toBe('Cards');
  });

  test('collapses multiple spaces', () => {
    expect(normalizeMethod('Interac  E  TRANSFER')).toBe('Interac E TRANSFER');
  });

  test('returns null for empty input', () => {
    expect(normalizeMethod(null)).toBeNull();
    expect(normalizeMethod('')).toBeNull();
  });
});

describe('normalizeStatus', () => {
  test('normalizes "Live"', () => {
    expect(normalizeStatus('Live')).toBe('Live');
    expect(normalizeStatus('live')).toBe('Live');
    expect(normalizeStatus('  Live  ')).toBe('Live');
  });

  test('normalizes "ready to go Live"', () => {
    expect(normalizeStatus('ready to go Live')).toBe('Ready to go Live');
    expect(normalizeStatus('Ready to go Live')).toBe('Ready to go Live');
    expect(normalizeStatus('READY TO GO LIVE')).toBe('Ready to go Live');
  });

  test('returns null for non-public statuses', () => {
    expect(normalizeStatus('Need live creds')).toBeNull();
    expect(normalizeStatus('Needs to test')).toBeNull();
    expect(normalizeStatus(null)).toBeNull();
  });
});

describe('resolveCountries', () => {
  const regionMap = loadRegionMap();

  test('resolves known regions', () => {
    expect(resolveCountries('Canada', regionMap)).toEqual(['CA']);
    expect(resolveCountries('UAE', regionMap)).toEqual(['AE']);
    expect(resolveCountries('India', regionMap)).toEqual(['IN']);
  });

  test('resolves Global to wildcard', () => {
    expect(resolveCountries('Global', regionMap)).toEqual(['*']);
  });

  test('resolves Europe to multiple countries', () => {
    const countries = resolveCountries('Europe', regionMap);
    expect(countries).toContain('GB');
    expect(countries).toContain('DE');
    expect(countries).toContain('FR');
    expect(countries.length).toBeGreaterThan(20);
  });

  test('resolves African sub-regions', () => {
    expect(resolveCountries('African Countries:\nKenya, Tanzania', regionMap)).toEqual(['KE', 'TZ']);
    expect(resolveCountries('African Countries:\nEgypt', regionMap)).toEqual(['EG']);
  });

  test('returns empty for unknown regions', () => {
    expect(resolveCountries('Narnia', regionMap)).toEqual([]);
  });

  test('handles null/empty', () => {
    expect(resolveCountries(null, regionMap)).toEqual([]);
    expect(resolveCountries('', regionMap)).toEqual([]);
  });
});

describe('parseExcelFile', () => {
  const excelPath = path.resolve(__dirname, '../../../../Paysecure Integrations.xlsx');

  test('parses Excel and returns rows', () => {
    const rows = parseExcelFile(excelPath);
    expect(rows.length).toBeGreaterThan(0);
    console.log(`Parsed ${rows.length} rows`);
  });

  test('every row has required fields', () => {
    const rows = parseExcelFile(excelPath);
    for (const row of rows) {
      expect(row.psp_name).toBeTruthy();
      expect(row.payment_method).toBeTruthy();
      expect(row.region).toBeTruthy();
      expect(row.countries.length).toBeGreaterThan(0);
      expect(['Live', 'Ready to go Live']).toContain(row.status);
      expect(row.tested).toBe(true);
    }
  });

  test('filters out untested rows', () => {
    const rows = parseExcelFile(excelPath);
    const untested = rows.filter((r) => !r.tested);
    expect(untested.length).toBe(0);
  });

  test('filters out non-Live/Ready statuses', () => {
    const rows = parseExcelFile(excelPath);
    const invalid = rows.filter(
      (r) => r.status !== 'Live' && r.status !== 'Ready to go Live'
    );
    expect(invalid.length).toBe(0);
  });

  test('compound methods are split into separate rows', () => {
    const rows = parseExcelFile(excelPath);
    const compound = rows.filter((r) => r.payment_method.includes(','));
    expect(compound.length).toBe(0);
    // "Cards, interac, PIX" should produce separate Cards, interac, PIX rows
    const hasCards = rows.some((r) => r.payment_method === 'Cards');
    const hasInterac = rows.some((r) => r.payment_method === 'interac');
    const hasPIX = rows.some((r) => r.payment_method === 'PIX');
    expect(hasCards).toBe(true);
    expect(hasInterac).toBe(true);
    expect(hasPIX).toBe(true);
  });

  test('psp_name is present but will be stripped at API level', () => {
    const rows = parseExcelFile(excelPath);
    // PSP name exists in parsed data (for DB storage) but API will strip it
    const withPsp = rows.filter((r) => r.psp_name);
    expect(withPsp.length).toBe(rows.length);
  });
});
