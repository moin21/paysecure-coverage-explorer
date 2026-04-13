import pg from 'pg';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

const schema = `
CREATE TABLE IF NOT EXISTS psp_integrations (
  id              SERIAL PRIMARY KEY,
  psp_name        VARCHAR(100)   NOT NULL,
  payment_method  VARCHAR(100)   NOT NULL,
  region          VARCHAR(100)   NOT NULL,
  countries       TEXT[]         NOT NULL,
  status          VARCHAR(50)    NOT NULL,
  tested          BOOLEAN        NOT NULL,
  synced_at       TIMESTAMP      NOT NULL,
  created_at      TIMESTAMP      DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS merchant_inquiries (
  id                  SERIAL PRIMARY KEY,
  company_name        VARCHAR(200)  NOT NULL,
  contact_name        VARCHAR(200)  NOT NULL,
  email               VARCHAR(200)  NOT NULL,
  regions_of_interest TEXT[]        NOT NULL,
  payment_methods     TEXT[]        NOT NULL,
  monthly_volume      VARCHAR(50),
  notes               TEXT,
  referral_source     VARCHAR(100),
  submitted_at        TIMESTAMP     DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sync_logs (
  id           SERIAL PRIMARY KEY,
  synced_at    TIMESTAMP  DEFAULT NOW(),
  rows_synced  INTEGER,
  status       VARCHAR(20),
  error_msg    TEXT
);
`;

async function migrate() {
  const client = await pool.connect();
  try {
    await client.query(schema);
    console.log('Migration complete: tables created.');
  } finally {
    client.release();
    await pool.end();
  }
}

migrate().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
