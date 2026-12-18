import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import request from 'supertest';
import { startTestApp } from './helpers/testApp.js';

// Frontend bisa punya lebih dari satu alamat (domain vercel.app dan domain sendiri), ditulis dipisah koma.
// Garis miring di akhir sengaja ikut ditulis, karena salah ketik seperti ini sering terjadi di pengaturan Vercel.
process.env.FRONTEND_URL = 'https://sambal-joelid.vercel.app, https://www.sambal-joelid.web.id/';
const { app, stop } = await startTestApp();
after(stop);

const izinUntuk = async (origin) => {
  const res = await request(app)
    .options('/api/v1/menu')
    .set('Origin', origin)
    .set('Access-Control-Request-Method', 'GET');
  return res.headers['access-control-allow-origin'];
};

test('semua alamat frontend di FRONTEND_URL boleh memanggil API', async () => {
  assert.equal(await izinUntuk('https://sambal-joelid.vercel.app'), 'https://sambal-joelid.vercel.app');
  assert.equal(await izinUntuk('https://www.sambal-joelid.web.id'), 'https://www.sambal-joelid.web.id');
});

test('alamat lain tetap ditolak', async () => {
  assert.equal(await izinUntuk('https://situs-lain.vercel.app'), undefined);
});
