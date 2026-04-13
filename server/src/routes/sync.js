import { Router } from 'express';
import pool from '../db/pool.js';

const router = Router();

/**
 * GET /api/sync/status
 * Returns last sync info. Internal use only.
 */
router.get('/status', async (_req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT synced_at AS "lastSync", rows_synced AS "rowCount", status
       FROM sync_logs
       ORDER BY synced_at DESC
       LIMIT 1`
    );

    if (rows.length === 0) {
      return res.json({ lastSync: null, rowCount: 0, status: 'never' });
    }

    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

export default router;
