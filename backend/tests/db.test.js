import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { startTestApp } from './helpers/testApp.js';

const { pool, stop } = await startTestApp();
after(stop);

test('backend tetap hidup saat database memutus koneksi yang sedang menganggur', async () => {
  const client = await pool.connect();
  client.release();

  assert.doesNotThrow(() => client.emit('error', new Error('koneksi diputus server')));

  const { rows } = await pool.query('SELECT 1 AS hidup');
  assert.equal(rows[0].hidup, 1);
});
