import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import request from 'supertest';
import { startTestApp } from './helpers/testApp.js';

const { app, pool, stop } = await startTestApp();
after(stop);

const SCRIPT = fileURLToPath(new URL('../scripts/createAdmin.js', import.meta.url));

// Jawaban dikirim lewat stdin, sama seperti orang yang mengetik di terminal.
const jalankan = (jawaban) => new Promise((resolve, reject) => {
  const proses = spawn(process.execPath, [SCRIPT], { env: process.env });
  let output = '';
  proses.stdout.on('data', (data) => { output += data; });
  proses.stderr.on('data', (data) => { output += data; });
  proses.on('error', reject);
  proses.on('close', (kode) => resolve({ kode, output }));
  proses.stdin.end(`${jawaban.join('\n')}\n`);
});

const masuk = (email, password) => request(app).post('/api/v1/auth/login').send({ email, password });

test('membuat akun admin yang bisa langsung login', async () => {
  const { kode, output } = await jalankan(['Admin Pusat', 'admin@example.com', '', 'sandi-admin-1', 'sandi-admin-1']);

  assert.equal(kode, 0, output);
  const res = await masuk('admin@example.com', 'sandi-admin-1');
  assert.equal(res.body.data.role, 'admin_pusat');
  assert.equal(res.body.data.redirect_url, '/admin/dashboard');
});

test('kata sandi tidak pernah tampil di layar', async () => {
  const { kode, output } = await jalankan(['Admin Dua', 'admin2@example.com', '', 'sandi-rahasia-2', 'sandi-rahasia-2']);

  assert.equal(kode, 0, output);
  assert.ok(!output.includes('sandi-rahasia-2'), output);
});

test('email salah atau kata sandi pendek ditolak tanpa membuat akun', async () => {
  const salahEmail = await jalankan(['Admin Pusat', 'bukan-email', '', 'sandi-admin-1', 'sandi-admin-1']);
  const pendek = await jalankan(['Admin Pusat', 'pendek@example.com', '', 'abc', 'abc']);

  assert.notEqual(salahEmail.kode, 0);
  assert.match(salahEmail.output, /Format email tidak valid/);
  assert.notEqual(pendek.kode, 0);
  assert.match(pendek.output, /Kata sandi minimal 8 karakter/);
  const { rows } = await pool.query("SELECT 1 FROM users WHERE email IN ('bukan-email', 'pendek@example.com')");
  assert.equal(rows.length, 0);
});

test('email milik customer tidak bisa diubah jadi admin', async () => {
  await request(app).post('/api/v1/auth/signup').send({
    nama_lengkap: 'Sinta Lestari',
    email: 'sinta@example.com',
    no_whatsapp: '085712345678',
    password: 'rahasia123',
    confirm_password: 'rahasia123',
  });
  const { kode, output } = await jalankan(['Sinta', 'sinta@example.com', '', 'sandi-admin-1', 'sandi-admin-1']);

  assert.notEqual(kode, 0);
  assert.match(output, /sudah dipakai akun lain/);
  const { rows } = await pool.query("SELECT role FROM users WHERE email = 'sinta@example.com'");
  assert.equal(rows[0].role, 'customer');
});

test('menjalankan ulang dengan email admin yang sama mengganti kata sandinya', async () => {
  await jalankan(['Admin Tiga', 'admin3@example.com', '', 'sandi-lama-33', 'sandi-lama-33']);
  const { kode, output } = await jalankan(['Admin Tiga', 'admin3@example.com', '', 'sandi-baru-33', 'sandi-baru-33']);

  assert.equal(kode, 0, output);
  assert.match(output, /Kata sandi .* diganti/);
  assert.equal((await masuk('admin3@example.com', 'sandi-lama-33')).status, 401);
  assert.equal((await masuk('admin3@example.com', 'sandi-baru-33')).status, 200);
});
