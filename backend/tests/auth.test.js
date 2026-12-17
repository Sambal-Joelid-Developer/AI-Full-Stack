import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import request from 'supertest';
import { startTestApp } from './helpers/testApp.js';

const { app, pool, stop } = await startTestApp();
after(stop);

const pendaftar = (email, tambahan = {}) => ({
  nama_lengkap: 'Sinta Lestari',
  email,
  no_whatsapp: '085712345678',
  password: 'rahasia123',
  confirm_password: 'rahasia123',
  ...tambahan,
});

for (const role of ['admin_pusat', 'pic_cabang']) {
  for (const path of ['/signup', '/register']) {
    test(`${path} dengan role ${role} tetap jadi akun customer`, async () => {
      const email = `${role}${path.replace('/', '-')}@example.com`;
      const res = await request(app)
        .post(`/api/v1/auth${path}`)
        .send(pendaftar(email, { role, id_store: 'cabang-tebet' }));

      assert.equal(res.status, 201);
      const { rows } = await pool.query('SELECT role, id_store FROM users WHERE email = $1', [email]);
      assert.deepEqual(rows, [{ role: 'customer', id_store: null }]);
    });
  }
}

test('daftar tanpa role diterima sebagai customer', async () => {
  const res = await request(app).post('/api/v1/auth/signup').send(pendaftar('tanpa-role@example.com'));

  assert.equal(res.status, 201);
  assert.equal(res.body.data.role, 'customer');
});

test('customer diarahkan ke halaman utama setelah login', async () => {
  await request(app).post('/api/v1/auth/signup').send(pendaftar('beranda@example.com'));
  const res = await request(app)
    .post('/api/v1/auth/login')
    .send({ email: 'beranda@example.com', password: 'rahasia123' });

  assert.equal(res.status, 200);
  assert.equal(res.body.data.redirect_url, '/');
});
