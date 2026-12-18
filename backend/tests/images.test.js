import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import request from 'supertest';
import { startTestApp } from './helpers/testApp.js';
import { buatAkun } from './helpers/users.js';

const { app, pool, stop } = await startTestApp();
after(stop);

const admin = await buatAkun(pool, { role: 'admin_pusat' });
const pic = await buatAkun(pool, { role: 'pic_cabang', id_store: 'cabang-tebet' });
const customer = await buatAkun(pool, { role: 'customer' });

// Header WebP asli (RIFF....WEBP) + isi acak; cukup untuk dikenali sebagai foto.
const WEBP = Buffer.concat([Buffer.from('RIFF'), Buffer.from([0x24, 0, 0, 0]), Buffer.from('WEBPVP8 '), Buffer.alloc(32, 7)]);
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(32, 1)]);

const unggah = (akun, isi, type = 'image/webp') => {
  const req = request(app).post('/api/v1/admin/images').set('Content-Type', type);
  if (akun) req.set('Authorization', akun.Authorization);
  return req.send(isi);
};

test('admin mengunggah foto lalu siapa pun bisa melihatnya dengan cache panjang', async () => {
  const res = await unggah(admin, WEBP);
  assert.equal(res.status, 201, res.body.message);
  const { id_image, url } = res.body.data;
  assert.equal(url, `/api/v1/images/${id_image}`);

  const foto = await request(app).get(url).buffer(true).parse((r, done) => {
    const bagian = [];
    r.on('data', (c) => bagian.push(c));
    r.on('end', () => done(null, Buffer.concat(bagian)));
  });
  assert.equal(foto.status, 200);
  assert.equal(foto.headers['content-type'], 'image/webp');
  assert.equal(foto.headers['cache-control'], 'public, max-age=31536000, immutable');
  assert.equal(foto.headers['x-content-type-options'], 'nosniff');
  assert.deepEqual(foto.body, WEBP);
});

test('jenis foto dibaca dari isinya, bukan dari label kiriman', async () => {
  const res = await unggah(admin, JPEG, 'image/png');
  assert.equal(res.status, 201, res.body.message);
  const foto = await request(app).get(res.body.data.url);
  assert.equal(foto.headers['content-type'], 'image/jpeg');
});

test('cuma admin yang boleh mengunggah', async () => {
  assert.equal((await unggah(null, WEBP)).status, 401);
  assert.equal((await unggah(pic, WEBP)).status, 403);
  assert.equal((await unggah(customer, WEBP)).status, 403);
});

test('file selain foto dan foto kebesaran ditolak dengan pesan jelas', async () => {
  const bukanFoto = await unggah(admin, Buffer.from('MZ ini program, bukan foto'), 'image/png');
  assert.equal(bukanFoto.status, 415);
  assert.equal(bukanFoto.body.message, 'File harus berupa foto JPG, PNG, atau WebP.');

  const kosong = await unggah(admin, Buffer.alloc(0));
  assert.equal(kosong.status, 415);

  const besar = await unggah(admin, Buffer.concat([JPEG, Buffer.alloc(300 * 1024)]), 'image/jpeg');
  assert.equal(besar.status, 413);
  assert.equal(besar.body.message, 'Ukuran foto maksimal 300 KB.');
});

test('foto yang tidak ada menjawab 404', async () => {
  for (const id of ['7b0f1c3e-2a4d-4c8e-9f1a-5d6e7f8a9b0c', 'bukan-uuid']) {
    assert.equal((await request(app).get(`/api/v1/images/${id}`)).status, 404, id);
  }
});
