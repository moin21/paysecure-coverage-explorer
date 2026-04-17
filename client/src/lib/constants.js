// Globe color tiers based on PSP density
export const GLOBE_COLORS = {
  noCoverage: '#1A1A2E',
  globalOnly: '#3D2A5E',
  tier1: '#5B3D8A',   // 1–2 regional PSPs
  tier2: '#7B4DB8',   // 3–5 regional PSPs
  tier3: '#9B6FD0',   // 6+ regional PSPs
};

export function getCountryColor(providerCount, hasGlobalCoverage) {
  if (providerCount === 0 && !hasGlobalCoverage) return GLOBE_COLORS.noCoverage;
  if (providerCount === 0 && hasGlobalCoverage) return GLOBE_COLORS.globalOnly;
  if (providerCount <= 2) return GLOBE_COLORS.tier1;
  if (providerCount <= 5) return GLOBE_COLORS.tier2;
  return GLOBE_COLORS.tier3;
}

export const VOLUME_OPTIONS = [
  '<$10K',
  '$10K–$100K',
  '$100K–$500K',
  '$500K+',
];

export const REFERRAL_OPTIONS = [
  'Google Search',
  'LinkedIn',
  'Referral',
  'Conference/Event',
  'Industry Publication',
  'Other',
];

// Country code to flag emoji
export function getFlagEmoji(countryCode) {
  if (!countryCode || countryCode === '*') return '';
  const codePoints = countryCode
    .toUpperCase()
    .split('')
    .map((char) => 127397 + char.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
}

// ── Region Accent Colors (for left-edge strip on country cards) ──
export const REGION_ACCENTS = {
  'Europe':        '#6366F1', // indigo
  'LATAM':         '#A855F7', // violet
  'Africa':        '#EAB308', // amber
  'Asia Pacific':  '#06B6D4', // cyan
  'North America': '#EC4899', // pink
  'Middle East':   '#F97316', // orange
  'Global':        '#5223BC', // brand purple (fallback)
};

// ── Region Groups ──
// Maps clean UI region names → raw DB region values
export const REGION_GROUPS = {
  'Europe':        ['Europe', 'UK & Europe', 'UK, Europe'],
  'LATAM':         ['LATAM', 'Brazil', 'Argentina', 'Mexico'],
  'Africa':        [
    'Africa',
    'Ghana',
    'African Countries:\nKenya, Tanzania',
    'African Countries:\nUganda, DRC, Zambia, Cameroon, Benin, CI, Rwanda',
    'African Countries:\nDRC, Zambia',
    'African Countries:\nEgypt',
  ],
  'Asia Pacific':  ['India', 'Philippines', 'Indonesia', 'South Korea', 'Australia'],
  'North America': ['Canada', 'US', 'USA'],
  'Middle East':   ['UAE'],
  'Global':        ['Global'],
};

// Reverse map: raw DB region → clean group name
export const RAW_REGION_TO_GROUP = {};
for (const [group, rawRegions] of Object.entries(REGION_GROUPS)) {
  for (const raw of rawRegions) {
    RAW_REGION_TO_GROUP[raw] = group;
  }
}

// ── Country Names (ISO → Display) ──
export const COUNTRY_NAMES = {
  AE: 'UAE', AR: 'Argentina', AT: 'Austria', AU: 'Australia',
  BE: 'Belgium', BG: 'Bulgaria', BJ: 'Benin', BO: 'Bolivia',
  BR: 'Brazil', CA: 'Canada', CD: 'DR Congo', CH: 'Switzerland',
  CI: 'Ivory Coast', CL: 'Chile', CM: 'Cameroon', CO: 'Colombia',
  CR: 'Costa Rica', CU: 'Cuba', CY: 'Cyprus', CZ: 'Czech Republic',
  DE: 'Germany', DK: 'Denmark', DO: 'Dominican Republic', EC: 'Ecuador',
  EE: 'Estonia', EG: 'Egypt', ES: 'Spain', FI: 'Finland',
  FR: 'France', GB: 'United Kingdom', GH: 'Ghana', GR: 'Greece',
  GT: 'Guatemala', HN: 'Honduras', HR: 'Croatia', HU: 'Hungary',
  ID: 'Indonesia', IE: 'Ireland', IN: 'India', IT: 'Italy',
  KE: 'Kenya', KR: 'South Korea', LT: 'Lithuania', LU: 'Luxembourg',
  LV: 'Latvia', MT: 'Malta', MX: 'Mexico', NG: 'Nigeria',
  NI: 'Nicaragua', NL: 'Netherlands', NO: 'Norway', PA: 'Panama',
  PE: 'Peru', PH: 'Philippines', PL: 'Poland', PT: 'Portugal',
  PY: 'Paraguay', RO: 'Romania', RW: 'Rwanda', SE: 'Sweden',
  SI: 'Slovenia', SK: 'Slovakia', SN: 'Senegal', SV: 'El Salvador',
  TZ: 'Tanzania', UG: 'Uganda', US: 'United States', UY: 'Uruguay',
  VE: 'Venezuela', ZA: 'South Africa', ZM: 'Zambia',
};

export function getCountryName(countryCode) {
  return COUNTRY_NAMES[countryCode] || countryCode;
}

// ── Region center coordinates for globe fly-to ──
// { lat, lng, altitude } — altitude controls zoom level
export const REGION_CENTERS = {
  'Europe':        { lat: 50, lng: 10, altitude: 1.8 },
  'LATAM':         { lat: -15, lng: -55, altitude: 2.2 },
  'Africa':        { lat: 5, lng: 20, altitude: 2.2 },
  'Asia Pacific':  { lat: 15, lng: 100, altitude: 2.5 },
  'North America': { lat: 45, lng: -100, altitude: 2.0 },
  'Middle East':   { lat: 25, lng: 55, altitude: 2.0 },
  'Global':        { lat: 20, lng: 0, altitude: 3.0 },
};

// Country center coordinates for fly-to
export const COUNTRY_CENTERS = {
  AE: { lat: 24, lng: 54 }, AR: { lat: -34, lng: -64 }, AT: { lat: 47.5, lng: 14 },
  AU: { lat: -25, lng: 134 }, BE: { lat: 50.8, lng: 4.4 }, BG: { lat: 42.7, lng: 25.5 },
  BJ: { lat: 9.3, lng: 2.3 }, BO: { lat: -16.3, lng: -63.6 },
  BR: { lat: -14, lng: -51 }, CA: { lat: 56, lng: -106 },
  CD: { lat: -4.3, lng: 21.8 }, CH: { lat: 46.8, lng: 8.2 }, CI: { lat: 7.5, lng: -5.5 },
  CL: { lat: -35.7, lng: -71 }, CM: { lat: 7.4, lng: 12.4 }, CO: { lat: 4, lng: -72 },
  CR: { lat: 9.7, lng: -83.8 }, CU: { lat: 21.5, lng: -80 },
  CY: { lat: 35.1, lng: 33.4 }, CZ: { lat: 49.8, lng: 15.5 }, DE: { lat: 51.2, lng: 10.5 },
  DK: { lat: 56.3, lng: 9.5 }, DO: { lat: 18.7, lng: -70.2 },
  EC: { lat: -1.8, lng: -78.2 }, EE: { lat: 58.6, lng: 25 },
  EG: { lat: 26.8, lng: 30.8 }, ES: { lat: 40.5, lng: -3.7 }, FI: { lat: 61.9, lng: 25.7 },
  FR: { lat: 46.2, lng: 2.2 }, GB: { lat: 55.4, lng: -3.4 }, GH: { lat: 7.9, lng: -1.0 },
  GR: { lat: 39.1, lng: 21.8 }, GT: { lat: 15.8, lng: -90.2 },
  HN: { lat: 15.2, lng: -86.2 }, HR: { lat: 45.1, lng: 15.2 }, HU: { lat: 47.2, lng: 19.5 },
  ID: { lat: -0.8, lng: 113.9 }, IE: { lat: 53.4, lng: -8 }, IN: { lat: 20.6, lng: 79 },
  IT: { lat: 41.9, lng: 12.6 }, KE: { lat: -0.02, lng: 37.9 }, KR: { lat: 35.9, lng: 128 },
  LT: { lat: 55.2, lng: 23.9 }, LU: { lat: 49.8, lng: 6.1 }, LV: { lat: 56.9, lng: 24.1 },
  MT: { lat: 35.9, lng: 14.4 }, MX: { lat: 23.6, lng: -102.6 }, NG: { lat: 9.1, lng: 8.7 },
  NI: { lat: 12.9, lng: -85.2 },
  NL: { lat: 52.1, lng: 5.3 }, NO: { lat: 60.5, lng: 8.5 }, PA: { lat: 8.5, lng: -80.8 },
  PE: { lat: -9.2, lng: -75 },
  PH: { lat: 12.9, lng: 121.8 }, PL: { lat: 51.9, lng: 19.1 }, PT: { lat: 39.4, lng: -8.2 },
  PY: { lat: -23.4, lng: -58.4 },
  RO: { lat: 45.9, lng: 25 }, RW: { lat: -1.9, lng: 29.9 }, SE: { lat: 60.1, lng: 18.6 },
  SI: { lat: 46.2, lng: 14.8 }, SK: { lat: 48.7, lng: 19.7 }, SN: { lat: 14.5, lng: -14.5 },
  SV: { lat: 13.8, lng: -88.9 },
  TZ: { lat: -6.4, lng: 34.9 }, UG: { lat: 1.4, lng: 32.3 }, US: { lat: 37.1, lng: -95.7 },
  UY: { lat: -32.5, lng: -55.8 }, VE: { lat: 6.4, lng: -66.6 },
  ZA: { lat: -30.6, lng: 22.9 }, ZM: { lat: -13.1, lng: 27.8 },
};
