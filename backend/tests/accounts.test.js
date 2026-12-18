import assert from 'node:assert/strict';
import { after, beforeEach, test } from 'node:test';
import { buatKlien } from './helpers/client.js';
import { startTestApp } from './helpers/testApp.js';
import { buatAkun } from './helpers/users.js';

const { app, pool, stop } = await startTestApp();
after(stop);
const kirim = buatKlien(app);

const ID_ACAK = '7b0f1c3e-2a4d-4c8e-9f1a-5d6e7f8a9b0c';
const admin = await buatAkun(pool, { role: 'admin_pusat', nama_lengkap: 'Admin Pusat' });
const customer = await buatAkun(pool, { role: 'customer' });
const pic = await buatAkun(pool, { role: 'pic_cabang', id_store: 'cabang-tebet', nama_lengkap: 'Sari' });

const PIC_BARU = {
  nama_lengkap: 'Doni Pratama', email: 'Doni@example.com', no_whatsapp: '081298765432',
  id_store: 'cabang-cervino', password: 'sandi-sementara',
};
const CABANG_BARU = { nama_cabang: 'Tebet Timur', alamat: 'Jl. Tebet Timur Raya', maps_url: 'https://maps.app.goo.gl/contoh' };

beforeEach(async () => {
  await pool.query("DELETE FROM users WHERE email IN ('doni@example.com', 'lain@example.com')");
  await pool.query("DELETE FROM daily_reports WHERE id_store LIKE 'cabang-tebet-timur%'");
  await pool.query("DELETE FROM stores WHERE nama_cabang LIKE 'Tebet Timur%'");
});

const simpanFoto = async () => (await pool.query(
  "INSERT INTO images (mime, data, size) VALUES ('image/webp', '\\x52494646', 4) RETURNING id_image",
)).rows[0].id_image;

const masuk = (email, password) => kirim('post', '/auth/login', null, { email, password });

test('cabang dan akun PIC cuma bisa diatur admin', async () => {
  const endpoint = [
    ['get', '/admin/branches'], ['post', '/admin/branches'], ['patch', '/admin/branches/cabang-tebet'],
    ['delete', '/admin/branches/cabang-tebet'],
    ['get', '/admin/pics'], ['post', '/admin/pics'], ['patch', `/admin/pics/${pic.id_user}`],
    ['post', `/admin/pics/${pic.id_user}/password`], ['delete', `/admin/pics/${pic.id_user}`],
  ];
  for (const [method, path] of endpoint) {
    assert.equal((await kirim(method, path)).status, 401, `${method} ${path}`);
    for (const akun of [pic, customer]) {
      assert.equal((await kirim(method, path, akun)).status, 403, `${akun.role} ${method} ${path}`);
    }
  }
});

test('daftar akun cuma berisi PIC, tanpa kata sandi', async () => {
  const { body, status } = await kirim('get', '/admin/pics', admin);
  assert.equal(status, 200);
  assert.deepEqual(body.data, [{
    id_user: pic.id_user, nama_lengkap: 'Sari', email: body.data[0].email, no_whatsapp: '081234567890',
    id_store: 'cabang-tebet', nama_cabang: 'PSPT', status: 'active',
  }]);
});

test('akun PIC buatan admin langsung bisa login', async () => {
  const res = await kirim('post', '/admin/pics', admin, { ...PIC_BARU, role: 'admin_pusat' });
  assert.equal(res.status, 201, res.body.message);
  assert.equal(res.body.data.nama_cabang, 'Cervino');
  assert.equal('password_hash' in res.body.data, false);

  const login = await masuk('doni@example.com', PIC_BARU.password);
  assert.equal(login.status, 200);
  assert.equal(login.body.data.role, 'pic_cabang');
  assert.equal(login.body.data.redirect_url, '/pic/dashboard');
});

test('isian akun PIC yang salah ditolak dengan penjelasan', async () => {
  const kasus = [
    [{ email: 'bukan-email' }, 400, /email/i],
    [{ no_whatsapp: '62812' }, 400, /diawali 08/],
    [{ password: 'pendek' }, 400, /minimal 8/],
    [{ nama_lengkap: 'Al' }, 400, /minimal 3/],
    [{ id_store: 'tidak-ada' }, 404, /Cabang tidak ditemukan/],
  ];
  for (const [ubah, status, pesan] of kasus) {
    const res = await kirim('post', '/admin/pics', admin, { ...PIC_BARU, ...ubah });
    assert.equal(res.status, status, JSON.stringify(ubah));
    assert.match(res.body.message, pesan);
  }

  await kirim('post', '/admin/pics', admin, PIC_BARU);
  const dobel = await kirim('post', '/admin/pics', admin, PIC_BARU);
  assert.equal(dobel.status, 409);
  assert.match(dobel.body.message, /sudah dipakai/);
});

test('admin bisa memindahkan cabang dan menonaktifkan PIC', async () => {
  const { body: { data } } = await kirim('post', '/admin/pics', admin, PIC_BARU);
  const path = `/admin/pics/${data.id_user}`;

  const pindah = await kirim('patch', path, admin, { id_store: 'cabang-rusun' });
  assert.equal(pindah.status, 200, pindah.body.message);
  assert.equal(pindah.body.data.nama_cabang, 'Rusun');
  assert.equal(pindah.body.data.no_whatsapp, PIC_BARU.no_whatsapp);

  assert.equal((await kirim('patch', path, admin, { id_store: null })).body.data.id_store, null);
  assert.equal((await kirim('patch', path, admin, { status: 'inactive' })).body.data.status, 'inactive');
  assert.equal((await masuk('doni@example.com', PIC_BARU.password)).status, 403);

  assert.equal((await kirim('patch', path, admin, { status: 'dibekukan' })).status, 400);
  assert.equal((await kirim('patch', path, admin, {})).status, 400);
  assert.equal((await kirim('patch', path, admin, { id_store: 'tidak-ada' })).status, 404);
});

test('admin bisa mengganti kata sandi PIC', async () => {
  const { body: { data } } = await kirim('post', '/admin/pics', admin, PIC_BARU);
  const path = `/admin/pics/${data.id_user}/password`;
  assert.equal((await kirim('post', path, admin, { password: 'pendek' })).status, 400);
  assert.equal((await kirim('post', path, admin, { password: 'sandi-pengganti' })).status, 200);
  assert.equal((await masuk('doni@example.com', PIC_BARU.password)).status, 401);
  assert.equal((await masuk('doni@example.com', 'sandi-pengganti')).status, 200);
});

test('akun selain PIC tidak bisa disentuh dari sini', async () => {
  for (const id of [admin.id_user, customer.id_user, ID_ACAK, 'bukan-uuid']) {
    assert.equal((await kirim('patch', `/admin/pics/${id}`, admin, { status: 'inactive' })).status, 404, id);
    assert.equal((await kirim('post', `/admin/pics/${id}/password`, admin, { password: 'sandi-pengganti' })).status, 404, id);
    assert.equal((await kirim('delete', `/admin/pics/${id}`, admin)).status, 404, id);
  }
});

test('daftar cabang berisi jumlah PIC dan cuma cabang yang tampil di website', async () => {
  const { body } = await kirim('get', '/admin/branches', admin);
  assert.deepEqual(body.data.map(({ nama_cabang, jumlah_pic }) => [nama_cabang, jumlah_pic]), [
    ['Cervino', 0], ['Sambal Joelid 2 Central Kitchen', 0], ['Rusun', 0], ['PSPT', 1],
  ]);
});

test('cabang baru langsung muncul di daftar cabang website', async () => {
  const res = await kirim('post', '/admin/branches', admin, CABANG_BARU);
  assert.equal(res.status, 201, res.body.message);
  assert.equal(res.body.data.id_store, 'cabang-tebet-timur');

  const { body } = await kirim('get', '/stores');
  assert.equal(body.data.at(-1).nama_cabang, 'Tebet Timur');
  assert.equal((await kirim('post', '/admin/branches', admin, CABANG_BARU)).status, 409);
});

test('info cabang bisa diubah dan isiannya diperiksa', async () => {
  await kirim('post', '/admin/branches', admin, CABANG_BARU);
  const path = '/admin/branches/cabang-tebet-timur';
  const res = await kirim('patch', path, admin, { nama_cabang: 'Tebet Timur Dalam', alamat: 'Jl. Tebet Timur Dalam' });
  assert.equal(res.status, 200, res.body.message);
  assert.equal(res.body.data.nama_cabang, 'Tebet Timur Dalam');
  assert.equal(res.body.data.maps_url, CABANG_BARU.maps_url);

  assert.equal((await kirim('patch', path, admin, { maps_url: 'javascript:alert(1)' })).status, 400);
  assert.equal((await kirim('patch', path, admin, { maps_url: 'https://situs-lain.example/x' })).status, 400);
  assert.equal((await kirim('patch', path, admin, { nama_cabang: '' })).status, 400);
  assert.equal((await kirim('patch', '/admin/branches/tidak-ada', admin, { nama_cabang: 'Baru' })).status, 404);
});

const SUDAH_ADA_PIC = 'Cabang ini sudah punya PIC. Ubah atau hapus PIC yang ada.';

test('satu cabang cuma boleh punya satu PIC', async () => {
  const ditolak = await kirim('post', '/admin/pics', admin, { ...PIC_BARU, id_store: 'cabang-tebet' });
  assert.equal(ditolak.status, 409);
  assert.equal(ditolak.body.message, SUDAH_ADA_PIC);
  assert.equal((await pool.query("SELECT 1 FROM users WHERE email = 'doni@example.com'")).rowCount, 0);

  const { body: { data } } = await kirim('post', '/admin/pics', admin, PIC_BARU);
  const pindah = await kirim('patch', `/admin/pics/${data.id_user}`, admin, { id_store: 'cabang-tebet' });
  assert.equal(pindah.status, 409);
  assert.equal(pindah.body.message, SUDAH_ADA_PIC);

  // PIC yang memang sudah di cabang itu tetap bisa diubah
  const sari = await kirim('patch', `/admin/pics/${pic.id_user}`, admin, { id_store: 'cabang-tebet', nama_lengkap: 'Sari' });
  assert.equal(sari.status, 200, sari.body.message);
});

test('PIC nonaktif tetap menempati cabangnya dan ikut terhitung', async () => {
  const { body: { data } } = await kirim('post', '/admin/pics', admin, { ...PIC_BARU, id_store: 'cabang-rusun' });
  await kirim('patch', `/admin/pics/${data.id_user}`, admin, { status: 'inactive' });

  const lagi = await kirim('post', '/admin/pics', admin, { ...PIC_BARU, email: 'lain@example.com', id_store: 'cabang-rusun' });
  assert.equal(lagi.status, 409);
  const { body } = await kirim('get', '/admin/branches', admin);
  assert.equal(body.data.find((cabang) => cabang.id_store === 'cabang-rusun').jumlah_pic, 1);
});

test('database ikut menolak PIC kedua di cabang yang sama', async () => {
  await assert.rejects(buatAkun(pool, { role: 'pic_cabang', id_store: 'cabang-tebet' }), { code: '23505' });
});

test('admin bisa menghapus PIC; laporannya tetap ada dan cabangnya bisa diisi lagi', async () => {
  const { body: { data } } = await kirim('post', '/admin/pics', admin, PIC_BARU);
  const { rows: [laporan] } = await pool.query(
    `INSERT INTO daily_reports (id_store, tanggal, id_user, isi) VALUES ('cabang-cervino', '2026-01-02', $1, '{}')
     RETURNING id_report`,
    [data.id_user],
  );

  const hapus = await kirim('delete', `/admin/pics/${data.id_user}`, admin);
  assert.equal(hapus.status, 200, hapus.body.message);
  assert.equal(hapus.body.message, 'Akun PIC dihapus.');
  const { body } = await kirim('get', '/admin/pics', admin);
  assert.equal(body.data.some((akun) => akun.id_user === data.id_user), false);

  const sisa = await pool.query('SELECT id_user FROM daily_reports WHERE id_report = $1', [laporan.id_report]);
  assert.deepEqual(sisa.rows, [{ id_user: null }]);
  await pool.query('DELETE FROM daily_reports WHERE id_report = $1', [laporan.id_report]);

  assert.equal((await kirim('post', '/admin/pics', admin, PIC_BARU)).status, 201);
});

const GOFOOD = 'https://gofood.co.id/jakarta/restaurant/sambal-joelid-tebet-timur-1a2b3c';

test('foto dan link GoFood cabang ikut tampil di website', async () => {
  const idFoto = await simpanFoto();
  const dibuat = await kirim('post', '/admin/branches', admin, { ...CABANG_BARU, gofood_url: GOFOOD, id_image: idFoto });
  assert.equal(dibuat.status, 201, dibuat.body.message);
  assert.equal(dibuat.body.data.image_url, `/api/v1/images/${idFoto}`);

  const { body } = await kirim('get', '/stores');
  const cabang = body.data.find(({ id_store }) => id_store === 'cabang-tebet-timur');
  assert.equal(cabang.gofood_url, GOFOOD);
  assert.equal(cabang.image_url, `/api/v1/images/${idFoto}`);
  assert.equal('id_image' in cabang, false);

  const { body: daftar } = await kirim('get', '/admin/branches', admin);
  const diAdmin = daftar.data.find(({ id_store }) => id_store === 'cabang-tebet-timur');
  assert.equal(diAdmin.gofood_url, GOFOOD);
  assert.equal(diAdmin.id_image, idFoto);
});

test('link GoFood dan foto cabang diperiksa', async () => {
  await kirim('post', '/admin/branches', admin, CABANG_BARU);
  const path = '/admin/branches/cabang-tebet-timur';
  for (const salah of ['http://gofood.co.id/jakarta', 'https://gofood.co.id.palsu.example/x', 'javascript:alert(1)']) {
    assert.equal((await kirim('patch', path, admin, { gofood_url: salah })).status, 400, salah);
  }
  const pendek = await kirim('patch', path, admin, { gofood_url: 'https://gofood.link/a/AbC123' });
  assert.equal(pendek.status, 200, pendek.body.message);
  assert.equal(pendek.body.data.gofood_url, 'https://gofood.link/a/AbC123');
  // dikosongkan dengan null (sama seperti link Google Maps)
  assert.equal((await kirim('patch', path, admin, { gofood_url: null })).body.data.gofood_url, null);

  const tanpaFoto = await kirim('patch', path, admin, { id_image: ID_ACAK });
  assert.equal(tanpaFoto.status, 400);
  assert.equal(tanpaFoto.body.message, 'Foto tidak ditemukan. Unggah ulang fotonya.');
});

test('cabang yang masih punya PIC tidak bisa dihapus', async () => {
  const res = await kirim('delete', '/admin/branches/cabang-tebet', admin);
  assert.equal(res.status, 409);
  assert.equal(res.body.message, 'Pindahkan atau hapus PIC cabang ini dulu.');
  assert.equal((await pool.query("SELECT 1 FROM stores WHERE id_store = 'cabang-tebet' AND is_listed")).rowCount, 1);
});

test('cabang yang sudah punya laporan disembunyikan, laporannya tetap ada', async () => {
  await kirim('post', '/admin/branches', admin, CABANG_BARU);
  await pool.query(
    "INSERT INTO daily_reports (id_store, tanggal, isi) VALUES ('cabang-tebet-timur', '2026-12-01', '{}')",
  );

  const res = await kirim('delete', '/admin/branches/cabang-tebet-timur', admin);
  assert.equal(res.status, 200, res.body.message);
  assert.deepEqual(res.body.data, { hidden: true });
  assert.equal(res.body.message, 'Cabang disembunyikan. Laporan lamanya tetap tersimpan.');

  const { body } = await kirim('get', '/stores');
  assert.equal(body.data.some(({ id_store }) => id_store === 'cabang-tebet-timur'), false);
  assert.equal((await pool.query("SELECT 1 FROM daily_reports WHERE id_store = 'cabang-tebet-timur'")).rowCount, 1);

  // dibuka lagi dengan nama yang sama: cabang lama muncul kembali beserta laporannya
  const lagi = await kirim('post', '/admin/branches', admin, { ...CABANG_BARU, alamat: 'Jl. Tebet Timur Baru' });
  assert.equal(lagi.status, 201, lagi.body.message);
  assert.equal(lagi.body.data.id_store, 'cabang-tebet-timur');
  assert.equal(lagi.body.data.alamat, 'Jl. Tebet Timur Baru');
});

test('cabang tanpa PIC dan tanpa laporan dihapus sungguhan', async () => {
  await kirim('post', '/admin/branches', admin, CABANG_BARU);
  const res = await kirim('delete', '/admin/branches/cabang-tebet-timur', admin);
  assert.equal(res.status, 200, res.body.message);
  assert.deepEqual(res.body.data, { hidden: false });
  assert.equal(res.body.message, 'Cabang dihapus.');
  assert.equal((await pool.query("SELECT 1 FROM stores WHERE id_store = 'cabang-tebet-timur'")).rowCount, 0);
  assert.equal((await kirim('delete', '/admin/branches/cabang-tebet-timur', admin)).status, 404);
});
