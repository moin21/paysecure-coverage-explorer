import { describe, test, expect } from '@jest/globals';
import {
  REGION_GROUPS,
  RAW_REGION_TO_GROUP,
  COUNTRY_NAMES,
  COUNTRY_CENTERS,
  REGION_CENTERS,
  getCountryName,
  getCountryColor,
  getFlagEmoji,
} from '../constants.js';

describe('REGION_GROUPS', () => {
  test('has all 7 clean region groups', () => {
    const groups = Object.keys(REGION_GROUPS);
    expect(groups).toContain('Europe');
    expect(groups).toContain('LATAM');
    expect(groups).toContain('Africa');
    expect(groups).toContain('Asia Pacific');
    expect(groups).toContain('North America');
    expect(groups).toContain('Middle East');
    expect(groups).toContain('Global');
    expect(groups.length).toBe(7);
  });

  test('Europe group contains raw DB region variants', () => {
    expect(REGION_GROUPS['Europe']).toContain('Europe');
    expect(REGION_GROUPS['Europe']).toContain('UK & Europe');
    expect(REGION_GROUPS['Europe']).toContain('UK, Europe');
  });

  test('Africa group contains all African sub-regions', () => {
    const africa = REGION_GROUPS['Africa'];
    expect(africa).toContain('Ghana');
    expect(africa.some((r) => r.includes('Kenya'))).toBe(true);
    expect(africa.some((r) => r.includes('Egypt'))).toBe(true);
  });
});

describe('RAW_REGION_TO_GROUP', () => {
  test('maps raw DB regions to clean groups', () => {
    expect(RAW_REGION_TO_GROUP['Europe']).toBe('Europe');
    expect(RAW_REGION_TO_GROUP['UK & Europe']).toBe('Europe');
    expect(RAW_REGION_TO_GROUP['Brazil']).toBe('LATAM');
    expect(RAW_REGION_TO_GROUP['Ghana']).toBe('Africa');
    expect(RAW_REGION_TO_GROUP['India']).toBe('Asia Pacific');
    expect(RAW_REGION_TO_GROUP['Canada']).toBe('North America');
    expect(RAW_REGION_TO_GROUP['UAE']).toBe('Middle East');
    expect(RAW_REGION_TO_GROUP['Global']).toBe('Global');
  });

  test('every raw region in REGION_GROUPS has a reverse mapping', () => {
    for (const [group, raws] of Object.entries(REGION_GROUPS)) {
      for (const raw of raws) {
        expect(RAW_REGION_TO_GROUP[raw]).toBe(group);
      }
    }
  });
});

describe('COUNTRY_NAMES', () => {
  test('has at least 50 countries', () => {
    expect(Object.keys(COUNTRY_NAMES).length).toBeGreaterThanOrEqual(50);
  });

  test('known countries resolve correctly', () => {
    expect(COUNTRY_NAMES['BR']).toBe('Brazil');
    expect(COUNTRY_NAMES['DE']).toBe('Germany');
    expect(COUNTRY_NAMES['US']).toBe('United States');
    expect(COUNTRY_NAMES['IN']).toBe('India');
    expect(COUNTRY_NAMES['AE']).toBe('UAE');
  });

  test('all codes are uppercase 2-letter', () => {
    for (const code of Object.keys(COUNTRY_NAMES)) {
      expect(code).toMatch(/^[A-Z]{2}$/);
    }
  });
});

describe('getCountryName', () => {
  test('returns name for known code', () => {
    expect(getCountryName('BR')).toBe('Brazil');
  });

  test('returns code for unknown code', () => {
    expect(getCountryName('ZZ')).toBe('ZZ');
  });
});

describe('COUNTRY_CENTERS', () => {
  test('has coordinates for all countries in COUNTRY_NAMES', () => {
    for (const code of Object.keys(COUNTRY_NAMES)) {
      expect(COUNTRY_CENTERS[code]).toBeDefined();
      expect(COUNTRY_CENTERS[code].lat).toBeDefined();
      expect(COUNTRY_CENTERS[code].lng).toBeDefined();
    }
  });

  test('coordinates are in valid ranges', () => {
    for (const [code, coord] of Object.entries(COUNTRY_CENTERS)) {
      expect(coord.lat).toBeGreaterThanOrEqual(-90);
      expect(coord.lat).toBeLessThanOrEqual(90);
      expect(coord.lng).toBeGreaterThanOrEqual(-180);
      expect(coord.lng).toBeLessThanOrEqual(180);
    }
  });
});

describe('REGION_CENTERS', () => {
  test('has fly-to coords for all region groups', () => {
    for (const group of Object.keys(REGION_GROUPS)) {
      expect(REGION_CENTERS[group]).toBeDefined();
      expect(REGION_CENTERS[group].lat).toBeDefined();
      expect(REGION_CENTERS[group].lng).toBeDefined();
      expect(REGION_CENTERS[group].altitude).toBeDefined();
    }
  });
});

describe('getCountryColor', () => {
  test('no coverage returns dark', () => {
    expect(getCountryColor(0, false)).toBe('#1A1A2E');
  });

  test('global only returns faint purple', () => {
    expect(getCountryColor(0, true)).toBe('#3D2A5E');
  });

  test('1-2 providers returns tier1', () => {
    expect(getCountryColor(1, false)).toBe('#5B3D8A');
    expect(getCountryColor(2, true)).toBe('#5B3D8A');
  });

  test('6+ providers returns brightest', () => {
    expect(getCountryColor(10, false)).toBe('#9B6FD0');
  });
});

describe('getFlagEmoji', () => {
  test('returns emoji for valid code', () => {
    const flag = getFlagEmoji('BR');
    expect(flag).toBeTruthy();
    expect(flag.length).toBeGreaterThan(0);
  });

  test('returns empty for null or wildcard', () => {
    expect(getFlagEmoji(null)).toBe('');
    expect(getFlagEmoji('*')).toBe('');
  });
});
