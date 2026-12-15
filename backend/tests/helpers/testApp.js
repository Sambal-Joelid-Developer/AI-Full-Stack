import { readdir, readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';

const MIGRATIONS_DIR = new URL('../../migrations/', import.meta.url);

const runMigrations = async (db) => {
  const files = (await readdir(MIGRATIONS_DIR)).filter((name) => name.endsWith('.sql')).sort();
  for (const name of files) {
    await db.exec(await readFile(new URL(name, MIGRATIONS_DIR), 'utf8'));
  }
};

// Postgres sementara di memori, skemanya dari file migrasi asli.
// Env diisi sebelum app di-import supaya tes tidak pernah nyambung ke Neon.
export const startTestApp = async () => {
  const db = await PGlite.create({ extensions: { pgcrypto } });
  await runMigrations(db);

  const server = new PGLiteSocketServer({ db, port: 0, host: '127.0.0.1', maxConnections: 20 });
  await server.start();

  Object.assign(process.env, {
    DATABASE_URL: '',
    PGHOST: '127.0.0.1',
    PGPORT: server.getServerConn().split(':').pop(),
    PGDATABASE: 'postgres',
    PGUSER: 'postgres',
    PGPASSWORD: 'postgres',
    JWT_SECRET: 'kunci-khusus-tes',
  });

  const { default: pool } = await import('../../src/config/db.js');
  if (pool.options.host !== '127.0.0.1') throw new Error('Tes harus memakai database sementara.');
  const { default: app } = await import('../../src/app.js');

  const stop = async () => {
    await pool.end();
    await server.stop();
    await db.close();
  };

  return { app, pool, stop };
};
