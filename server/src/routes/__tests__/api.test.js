import { describe, test, expect, beforeAll, afterAll } from '@jest/globals';

const BASE = 'http://localhost:3001';

// These tests require the server to be running: node src/index.js
describe('Coverage API', () => {
  test('GET /api/health returns ok', async () => {
    const res = await fetch(`${BASE}/api/health`);
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data.status).toBe('ok');
  });

  test('GET /api/coverage/countries returns country list', async () => {
    const res = await fetch(`${BASE}/api/coverage/countries`);
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data.countries).toBeDefined();
    expect(data.countries.length).toBeGreaterThan(0);
    expect(data).toHaveProperty('hasGlobalCoverage');
    expect(data).toHaveProperty('globalMethodCount');
  });

  test('countries response never contains psp_name', async () => {
    const res = await fetch(`${BASE}/api/coverage/countries`);
    const text = await res.text();
    expect(text.toLowerCase()).not.toContain('psp_name');
    expect(text.toLowerCase()).not.toContain('pspname');
    // providerCount is OK, pspCount is not
    expect(text).not.toContain('pspCount');
  });

  test('each country has required fields', async () => {
    const res = await fetch(`${BASE}/api/coverage/countries`);
    const data = await res.json();
    for (const c of data.countries) {
      expect(c).toHaveProperty('countryCode');
      expect(c).toHaveProperty('methodCount');
      expect(c).toHaveProperty('hasLive');
      expect(c).toHaveProperty('hasReady');
      expect(c).toHaveProperty('providerCount');
      expect(c.countryCode).toMatch(/^[A-Z]{2}$/);
    }
  });

  test('GET /api/coverage/methods returns array of strings', async () => {
    const res = await fetch(`${BASE}/api/coverage/methods`);
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(Array.isArray(data)).toBe(true);
    expect(data.length).toBeGreaterThan(0);
    expect(typeof data[0]).toBe('string');
  });

  test('GET /api/coverage/regions returns array of strings', async () => {
    const res = await fetch(`${BASE}/api/coverage/regions`);
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(Array.isArray(data)).toBe(true);
    expect(data.length).toBeGreaterThan(0);
  });

  test('GET /api/coverage/BR returns methods for Brazil', async () => {
    const res = await fetch(`${BASE}/api/coverage/BR`);
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data.countryCode).toBe('BR');
    expect(data.methods.length).toBeGreaterThan(0);
    // No PSP names in response
    const text = JSON.stringify(data);
    expect(text.toLowerCase()).not.toContain('psp_name');
  });

  test('country detail methods are deduplicated', async () => {
    const res = await fetch(`${BASE}/api/coverage/BR`);
    const data = await res.json();
    const methodNames = data.methods.map((m) => m.method);
    const unique = new Set(methodNames);
    expect(methodNames.length).toBe(unique.size);
  });

  test('country detail methods sorted: Live first', async () => {
    const res = await fetch(`${BASE}/api/coverage/BR`);
    const data = await res.json();
    const liveIdx = data.methods.findIndex((m) => m.status === 'Live');
    const readyIdx = data.methods.findIndex(
      (m) => m.status === 'Ready to go Live'
    );
    if (liveIdx >= 0 && readyIdx >= 0) {
      expect(liveIdx).toBeLessThan(readyIdx);
    }
  });

  test('GET /api/coverage/countries with region filter', async () => {
    const res = await fetch(
      `${BASE}/api/coverage/countries?region=Canada`
    );
    const data = await res.json();
    expect(res.status).toBe(200);
    const codes = data.countries.map((c) => c.countryCode);
    expect(codes).toContain('CA');
  });

  test('GET /api/coverage/grouped returns regions with methods and countries', async () => {
    const res = await fetch(`${BASE}/api/coverage/grouped`);
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(Array.isArray(data)).toBe(true);
    expect(data.length).toBe(6); // 6 regions (Global merged into each)

    // Check structure
    for (const group of data) {
      expect(group).toHaveProperty('region');
      expect(group).toHaveProperty('methods');
      expect(group).toHaveProperty('countries');
      expect(Array.isArray(group.methods)).toBe(true);
      expect(Array.isArray(group.countries)).toBe(true);

      // No PSP names
      const text = JSON.stringify(group);
      expect(text.toLowerCase()).not.toContain('psp_name');

      // Methods have correct shape
      for (const m of group.methods) {
        expect(m).toHaveProperty('method');
        expect(m).toHaveProperty('status');
        expect(['Live', 'Ready to go Live']).toContain(m.status);
      }
    }
  });

  test('grouped regions are in correct order', async () => {
    const res = await fetch(`${BASE}/api/coverage/grouped`);
    const data = await res.json();
    const names = data.map((d) => d.region);
    expect(names).toEqual([
      'Europe', 'LATAM', 'Africa', 'Asia Pacific',
      'North America', 'Middle East',
    ]);
  });

  test('grouped Europe has 30 countries', async () => {
    const res = await fetch(`${BASE}/api/coverage/grouped`);
    const data = await res.json();
    const europe = data.find((d) => d.region === 'Europe');
    expect(europe.countries.length).toBe(30);
    expect(europe.countries).toContain('GB');
    expect(europe.countries).toContain('DE');
  });

  test('GET /api/sync/status returns sync info', async () => {
    const res = await fetch(`${BASE}/api/sync/status`);
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data).toHaveProperty('lastSync');
    expect(data).toHaveProperty('rowCount');
    expect(data).toHaveProperty('status');
  });

  test('unknown country returns empty methods', async () => {
    const res = await fetch(`${BASE}/api/coverage/ZZ`);
    const data = await res.json();
    expect(res.status).toBe(200);
    // ZZ doesn't exist but Global PSPs may still show
    expect(data.countryCode).toBe('ZZ');
    expect(Array.isArray(data.methods)).toBe(true);
  });
});

describe('Inquiry API', () => {
  test('POST /api/inquiry with valid data returns 201', async () => {
    const res = await fetch(`${BASE}/api/inquiry`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        companyName: 'Test Corp',
        contactName: 'John Doe',
        email: 'john@test.com',
        regionsOfInterest: ['Europe', 'LATAM'],
        paymentMethods: ['Cards', 'PIX'],
        monthlyVolume: '$10K–$100K',
        notes: 'Test inquiry',
        referralSource: 'Website',
        gdprConsent: 'true',
      }),
    });
    const data = await res.json();
    expect(res.status).toBe(201);
    expect(data.success).toBe(true);
    expect(data.inquiryId).toBeDefined();
    expect(data.message).toContain('1 business day');
  });

  test('POST /api/inquiry without required fields returns 400', async () => {
    const res = await fetch(`${BASE}/api/inquiry`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ companyName: 'Incomplete' }),
    });
    const data = await res.json();
    expect(res.status).toBe(400);
    expect(data.errors).toBeDefined();
    expect(data.errors.length).toBeGreaterThan(0);
  });

  test('POST /api/inquiry without GDPR consent returns 400', async () => {
    const res = await fetch(`${BASE}/api/inquiry`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        companyName: 'Test Corp',
        contactName: 'John Doe',
        email: 'john@test.com',
        regionsOfInterest: ['Europe'],
        paymentMethods: ['Cards'],
        gdprConsent: 'false',
      }),
    });
    expect(res.status).toBe(400);
  });

  test('POST /api/inquiry with invalid email returns 400', async () => {
    const res = await fetch(`${BASE}/api/inquiry`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        companyName: 'Test Corp',
        contactName: 'John Doe',
        email: 'not-an-email',
        regionsOfInterest: ['Europe'],
        paymentMethods: ['Cards'],
        gdprConsent: 'true',
      }),
    });
    expect(res.status).toBe(400);
  });
});
