import pool from './pool.js';
import { parseExcelFile } from '../services/excel-parser.js';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function seed() {
  const excelPath = path.resolve(__dirname, '../../../Paysecure Integrations.xlsx');
  console.log('Parsing Excel file:', excelPath);

  const rows = parseExcelFile(excelPath);
  console.log(`Parsed ${rows.length} valid rows from Excel.`);

  const client = await pool.connect();
  const syncedAt = new Date();

  try {
    await client.query('BEGIN');

    // Clear existing data
    await client.query('TRUNCATE psp_integrations RESTART IDENTITY');

    // Insert rows
    const insertQuery = `
      INSERT INTO psp_integrations (psp_name, payment_method, region, countries, status, tested, synced_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
    `;

    for (const row of rows) {
      await client.query(insertQuery, [
        row.psp_name,
        row.payment_method,
        row.region,
        row.countries,
        row.status,
        row.tested,
        syncedAt,
      ]);
    }

    // Log sync
    await client.query(
      'INSERT INTO sync_logs (rows_synced, status) VALUES ($1, $2)',
      [rows.length, 'success']
    );

    await client.query('COMMIT');
    console.log(`Seeded ${rows.length} rows. Sync logged.`);
  } catch (err) {
    await client.query('ROLLBACK');
    await client.query(
      'INSERT INTO sync_logs (rows_synced, status, error_msg) VALUES ($1, $2, $3)',
      [0, 'failed', err.message]
    );
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
