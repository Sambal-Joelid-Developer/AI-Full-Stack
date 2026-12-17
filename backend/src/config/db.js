import dotenv from 'dotenv';
import pg from 'pg';
import { attachDatabasePool } from '@vercel/functions';

dotenv.config();
const { Pool } = pg;

const isNeonOrProduction =
  Boolean(process.env.DATABASE_URL) || process.env.NODE_ENV === 'production';

const pool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: isNeonOrProduction ? { rejectUnauthorized: false } : false,
    })
  : new Pool({
      host: process.env.PGHOST,
      port: Number(process.env.PGPORT) || 5432,
      database: process.env.PGDATABASE,
      user: process.env.PGUSER,
      password: process.env.PGPASSWORD,
    });

// Neon memutus koneksi yang lama menganggur. Tanpa penangkap ini seluruh proses ikut mati.
pool.on('error', (err) => console.error('Koneksi database menganggur terputus:', err.message));

// Di Vercel koneksi menganggur ditutup dulu sebelum fungsinya ditidurkan. Di lokal tidak berpengaruh.
attachDatabasePool(pool);

export default pool;
