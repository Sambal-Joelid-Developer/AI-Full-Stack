import assert from 'node:assert/strict';
import { after, beforeEach, test } from 'node:test';
import { buatKlien } from './helpers/client.js';
import { startTestApp } from './helpers/testApp.js';
import { buatAkun } from './helpers/users.js';

const { app, pool, stop } = await startTestApp();
after(stop);
const kirim = buatKlien(app);

const admin = await buatAkun(pool, { role: 'admin_pusat' });
const pic = await buatAkun(pool, { role: 'pic_cabang', id_store: 'cabang-tebet' });

// Simpan keadaan awal tabel menu cabang supaya tiap tes mulai dari data hasil migrasi
const { rows: AWAL } = await pool.query('SELECT * FROM store_menu');
beforeEach(async () => {
  await pool.query('DELETE FROM store_menu');
  await pool.query("DELETE FROM menu_items WHERE name LIKE 'Uji %'");
  for (const baris of AWAL) {
    await pool.query(
      'INSERT INTO store_menu (id_store, id_menu_item, price_idr, is_available) VALUES ($1, $2, $3, $4)',
      [baris.id_store, baris.id_menu_item, baris.price_idr, baris.is_available],
    );
  }
});

const menuCabang = async (store) => (await kirim('get', `/menu?store=${store}`)).body;
const cari = (daftar, nama) => daftar.find((item) => item.name === nama);
const idLele = async () => cari((await menuCabang('cabang-tebet')).data, 'Lele').id;

test('setiap cabang mulai dengan menu & harga yang sama dengan katalog lama', async () => {
  for (const store of ['cabang-cervino', 'cabang-kantin-graha-mandiri', 'cabang-rusun', 'cabang-tebet']) {
    const { data, store: dipakai } = await menuCabang(store);
    assert.equal(dipakai, store);
    assert.equal(data.length, 34, store);
    assert.deepEqual(cari(data, 'Lele'), {
      id: cari(data, 'Lele').id, name: 'Lele', category: 'Lauk', price: 15000, available: true, image_url: null,
    });
  }
});

test('tanpa pilihan cabang, menu cabang pertama yang dipakai; cabang asing ditolak', async () => {
  const { body } = await kirim('get', '/menu');
  assert.equal(body.store, 'cabang-cervino');
  assert.equal(body.data[0].name, 'Nasi Putih');
  const asing = await kirim('get', '/menu?store=cabang-entah');
  assert.equal(asing.status, 404);
  assert.equal(asing.body.message, 'Cabang tidak ditemukan.');
});

test('harga & stok diatur per cabang tanpa mengubah cabang lain', async () => {
  const id = await idLele();
  const ubah = await kirim('put', `/admin/menu/${id}/stores/cabang-rusun`, admin, { price: 16000, available: false });
  assert.equal(ubah.status, 200, ubah.body.message);

  assert.deepEqual(
    (({ price, available }) => ({ price, available }))(cari((await menuCabang('cabang-rusun')).data, 'Lele')),
    { price: 16000, available: false },
  );
  assert.equal(cari((await menuCabang('cabang-tebet')).data, 'Lele').price, 15000);

  assert.equal((await kirim('put', `/admin/menu/${id}/stores/cabang-rusun`, admin, { price: -1, available: true })).status, 400);
  assert.equal((await kirim('put', `/admin/menu/${id}/stores/cabang-entah`, admin, { price: 1000, available: true })).status, 404);
  assert.equal((await kirim('put', '/admin/menu/99999/stores/cabang-rusun', admin, { price: 1000, available: true })).status, 404);
});

test('melepas menu dari satu cabang tidak menghapusnya di cabang lain', async () => {
  const id = await idLele();
  const lepas = await kirim('delete', `/admin/menu/${id}/stores/cabang-rusun`, admin);
  assert.equal(lepas.status, 200, lepas.body.message);
  assert.equal(cari((await menuCabang('cabang-rusun')).data, 'Lele'), undefined);
  assert.ok(cari((await menuCabang('cabang-tebet')).data, 'Lele'));

  // menu yang dilepas muncul di daftar "menu lain" admin untuk cabang itu, dan bisa dipasang lagi
  const { body } = await kirim('get', '/admin/menu?store=cabang-rusun', admin);
  assert.equal(body.data.items.length, 33);
  assert.deepEqual(body.data.others.map(({ name }) => name), ['Lele']);
  assert.equal((await kirim('put', `/admin/menu/${id}/stores/cabang-rusun`, admin, { price: 15000, available: true })).status, 200);
  assert.equal((await menuCabang('cabang-rusun')).data.length, 34);
});

test('menu baru bisa langsung dipasang di beberapa cabang dengan harga masing-masing', async () => {
  const baru = await kirim('post', '/admin/menu', admin, {
    name: 'Uji Pecel Ayam', category: 'Lauk',
    stores: [{ id_store: 'cabang-rusun', price: 21000 }, { id_store: 'cabang-tebet', price: 22000 }],
  });
  assert.equal(baru.status, 201, baru.body.message);

  assert.equal(cari((await menuCabang('cabang-rusun')).data, 'Uji Pecel Ayam').price, 21000);
  assert.equal(cari((await menuCabang('cabang-tebet')).data, 'Uji Pecel Ayam').price, 22000);
  assert.equal(cari((await menuCabang('cabang-cervino')).data, 'Uji Pecel Ayam'), undefined);

  const dobel = await kirim('post', '/admin/menu', admin, { name: 'uji pecel ayam', category: 'Lauk', stores: [{ id_store: 'cabang-rusun', price: 1 }] });
  assert.equal(dobel.status, 409);
  assert.equal(dobel.body.message, 'Nama menu ini sudah ada.');

  const salah = [
    { name: 'Uji Es', category: 'Gorengan', stores: [{ id_store: 'cabang-rusun', price: 1 }] },
    { name: 'Uji Es', category: 'Minuman', stores: [] },
    { name: 'Uji Es', category: 'Minuman', stores: [{ id_store: 'cabang-rusun', price: 1.5 }] },
  ];
  for (const isi of salah) assert.equal((await kirim('post', '/admin/menu', admin, isi)).status, 400, JSON.stringify(isi));
  const cabangAsing = await kirim('post', '/admin/menu', admin, { name: 'Uji Es', category: 'Minuman', stores: [{ id_store: 'cabang-entah', price: 1 }] });
  assert.equal(cabangAsing.status, 404);
});

test('nama, kategori, dan foto menu berlaku di semua cabang', async () => {
  const id = await idLele();
  const foto = await pool.query("INSERT INTO images (mime, data, size) VALUES ('image/webp', '\\x00', 1) RETURNING id_image");
  const { id_image } = foto.rows[0];

  const ubah = await kirim('patch', `/admin/menu/${id}`, admin, { id_image });
  assert.equal(ubah.status, 200, ubah.body.message);
  for (const store of ['cabang-rusun', 'cabang-tebet']) {
    assert.equal(cari((await menuCabang(store)).data, 'Lele').image_url, `/api/v1/images/${id_image}`);
  }

  assert.equal((await kirim('patch', `/admin/menu/${id}`, admin, { id_image: '7b0f1c3e-2a4d-4c8e-9f1a-5d6e7f8a9b0c' })).status, 400);
  assert.equal((await kirim('patch', `/admin/menu/${id}`, admin, { name: 'Ayam' })).status, 409);
  assert.equal((await kirim('patch', `/admin/menu/${id}`, admin, { id_image: null })).body.data.image_url, null);
});

test('menghapus menu menghilangkannya dari semua cabang', async () => {
  const { body } = await kirim('post', '/admin/menu', admin, { name: 'Uji Hapus', category: 'Sayur', stores: [{ id_store: 'cabang-rusun', price: 5000 }] });
  const hapus = await kirim('delete', `/admin/menu/${body.data.id}`, admin);
  assert.equal(hapus.status, 200, hapus.body.message);
  assert.equal(cari((await menuCabang('cabang-rusun')).data, 'Uji Hapus'), undefined);
  assert.equal((await kirim('delete', `/admin/menu/${body.data.id}`, admin)).status, 404);
});

test('menu satu cabang bisa disalin ke cabang lain tanpa menimpa harga yang sudah ada', async () => {
  await pool.query("DELETE FROM store_menu WHERE id_store = 'cabang-rusun' AND id_menu_item <> $1", [await idLele()]);
  await kirim('put', `/admin/menu/${await idLele()}/stores/cabang-rusun`, admin, { price: 17000, available: true });

  const salin = await kirim('post', '/admin/menu/copy', admin, { from: 'cabang-tebet', to: 'cabang-rusun' });
  assert.equal(salin.status, 200, salin.body.message);
  assert.equal(salin.body.data.added, 33);
  const { data } = await menuCabang('cabang-rusun');
  assert.equal(data.length, 34);
  assert.equal(cari(data, 'Lele').price, 17000);

  assert.equal((await kirim('post', '/admin/menu/copy', admin, { from: 'cabang-tebet', to: 'cabang-tebet' })).status, 400);
});

test('pengaturan menu cuma untuk admin', async () => {
  const id = await idLele();
  const endpoint = [
    ['get', '/admin/menu?store=cabang-rusun'], ['post', '/admin/menu'], ['patch', `/admin/menu/${id}`],
    ['put', `/admin/menu/${id}/stores/cabang-rusun`], ['delete', `/admin/menu/${id}/stores/cabang-rusun`],
    ['delete', `/admin/menu/${id}`], ['post', '/admin/menu/copy'],
  ];
  for (const [method, path] of endpoint) {
    assert.equal((await kirim(method, path)).status, 401, `${method} ${path}`);
    assert.equal((await kirim(method, path, pic)).status, 403, `${method} ${path}`);
  }
  assert.equal((await kirim('get', '/admin/menu', admin)).status, 400);
});
