import { Router } from 'express';
import pool from '../db/pool.js';

const router = Router();

/**
 * GET /api/coverage/countries
 * Returns aggregated country coverage data. Never exposes psp_name.
 */
router.get('/countries', async (req, res, next) => {
  try {
    const { region, method, status } = req.query;

    let baseQuery = `
      SELECT
        country_code,
        COUNT(DISTINCT payment_method) AS method_count,
        BOOL_OR(status = 'Live') AS has_live,
        BOOL_OR(status = 'Ready to go Live') AS has_ready,
        COUNT(DISTINCT psp_name) AS psp_count
      FROM psp_integrations, unnest(countries) AS country_code
    `;

    const conditions = [];
    const params = [];

    if (region) {
      const regions = Array.isArray(region) ? region : [region];
      params.push(regions);
      conditions.push(`region = ANY($${params.length})`);
    }

    if (method) {
      const methods = Array.isArray(method) ? method : [method];
      params.push(methods);
      conditions.push(`payment_method = ANY($${params.length})`);
    }

    if (status && status !== 'Both') {
      params.push(status);
      conditions.push(`status = $${params.length}`);
    }

    if (conditions.length > 0) {
      baseQuery += ' WHERE ' + conditions.join(' AND ');
    }

    baseQuery += ' GROUP BY country_code';

    const { rows } = await pool.query(baseQuery, params);

    // Handle Global PSPs: expand '*' to signal frontend to highlight all
    const hasGlobal = rows.some((r) => r.country_code === '*');
    const globalRow = rows.find((r) => r.country_code === '*');

    const result = rows
      .filter((r) => r.country_code !== '*')
      .map((r) => ({
        countryCode: r.country_code,
        methodCount: parseInt(r.method_count),
        hasLive: r.has_live,
        hasReady: r.has_ready,
        providerCount: parseInt(r.psp_count),
      }));

    res.json({
      countries: result,
      hasGlobalCoverage: hasGlobal,
      globalMethodCount: globalRow ? parseInt(globalRow.method_count) : 0,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/coverage/grouped
 * Returns coverage data grouped by region with methods and countries. No PSP names.
 */
router.get('/grouped', async (_req, res, next) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        region,
        payment_method,
        status,
        countries
      FROM psp_integrations
      ORDER BY region, payment_method
    `);

    // Map raw DB regions to clean group names
    const REGION_MAP = {
      'Europe': 'Europe', 'UK & Europe': 'Europe', 'UK, Europe': 'Europe',
      'LATAM': 'LATAM', 'Brazil': 'LATAM', 'Argentina': 'LATAM', 'Mexico': 'LATAM',
      'India': 'Asia Pacific', 'Philippines': 'Asia Pacific', 'Indonesia': 'Asia Pacific',
      'South Korea': 'Asia Pacific', 'Australia': 'Asia Pacific',
      'Canada': 'North America', 'US': 'North America', 'USA': 'North America',
      'UAE': 'Middle East',
      'Global': 'Global',
    };
    // African regions all map to Africa
    const getGroup = (region) => {
      if (REGION_MAP[region]) return REGION_MAP[region];
      if (region.startsWith('African') || region === 'Ghana') return 'Africa';
      return region;
    };

    // Group by clean region group
    const groupMap = new Map();

    for (const row of rows) {
      const group = getGroup(row.region);

      if (!groupMap.has(group)) {
        groupMap.set(group, { methods: new Map(), countries: new Set() });
      }
      const entry = groupMap.get(group);

      // Deduplicate methods: prefer Live over Ready
      const existing = entry.methods.get(row.payment_method);
      if (!existing || (row.status === 'Live' && existing.status !== 'Live')) {
        entry.methods.set(row.payment_method, { method: row.payment_method, status: row.status });
      }

      // Collect countries (exclude * for Global)
      for (const c of row.countries) {
        if (c !== '*') entry.countries.add(c);
      }
    }

    // Merge Global methods into every other region
    const globalEntry = groupMap.get('Global');
    if (globalEntry) {
      for (const [groupName, entry] of groupMap) {
        if (groupName === 'Global') continue;
        for (const [method, mData] of globalEntry.methods) {
          const existing = entry.methods.get(method);
          if (!existing || (mData.status === 'Live' && existing.status !== 'Live')) {
            entry.methods.set(method, { ...mData });
          }
        }
      }
    }

    // Sort groups in display order — Global is now merged, remove it
    const ORDER = ['Europe', 'LATAM', 'Africa', 'Asia Pacific', 'North America', 'Middle East'];
    const result = [];
    for (const groupName of ORDER) {
      const data = groupMap.get(groupName);
      if (!data) continue;

      const methods = Array.from(data.methods.values()).sort((a, b) => {
        if (a.status === 'Live' && b.status !== 'Live') return -1;
        if (a.status !== 'Live' && b.status === 'Live') return 1;
        return a.method.localeCompare(b.method);
      });

      result.push({
        region: groupName,
        methods,
        countries: Array.from(data.countries).sort(),
      });
    }

    res.json(result);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/coverage/methods
 * Returns distinct list of all payment method names.
 * MUST be defined before /:countryCode to avoid route conflict.
 */
router.get('/methods', async (_req, res, next) => {
  try {
    const { rows } = await pool.query(
      'SELECT DISTINCT payment_method FROM psp_integrations ORDER BY payment_method'
    );
    res.json(rows.map((r) => r.payment_method));
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/coverage/regions
 * Returns distinct list of all region names.
 * MUST be defined before /:countryCode to avoid route conflict.
 */
router.get('/regions', async (_req, res, next) => {
  try {
    const { rows } = await pool.query(
      'SELECT DISTINCT region FROM psp_integrations ORDER BY region'
    );
    res.json(rows.map((r) => r.region));
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/coverage/:countryCode
 * Returns deduplicated payment methods for a country. Never exposes psp_name.
 */
router.get('/:countryCode', async (req, res, next) => {
  try {
    const { countryCode } = req.params;
    const code = countryCode.toUpperCase();

    // Find methods for this specific country OR global PSPs
    const { rows } = await pool.query(
      `
      SELECT
        payment_method AS method,
        status
      FROM psp_integrations
      WHERE $1 = ANY(countries) OR '*' = ANY(countries)
      ORDER BY payment_method, status
      `,
      [code]
    );

    // Deduplicate: if a method has both Live and Ready, prefer Live
    const methodMap = new Map();
    for (const row of rows) {
      const existing = methodMap.get(row.method);
      if (!existing || (row.status === 'Live' && existing.status !== 'Live')) {
        methodMap.set(row.method, {
          method: row.method,
          status: row.status,
        });
      }
    }

    const methods = Array.from(methodMap.values()).sort((a, b) => {
      if (a.status === 'Live' && b.status !== 'Live') return -1;
      if (a.status !== 'Live' && b.status === 'Live') return 1;
      return a.method.localeCompare(b.method);
    });

    res.json({ countryCode: code, methods });
  } catch (err) {
    next(err);
  }
});

export default router;
