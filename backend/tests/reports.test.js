import assert from 'node:assert/strict';
import { after, beforeEach, test } from 'node:test';
import request from 'supertest';
import { getOperationalDate, shiftDate } from '../src/utils/reportDate.js';
import { contohLaporan } from './helpers/report.js';
import { startTestApp } from './helpers/testApp.js';
import { buatAkun } from './helpers/users.js';

const { app, pool, stop } = await startTestApp();
after(stop);

const HARI_INI = getOperationalDate();
const KEMARIN = shiftDate(HARI_INI, -1);
const ID_ACAK = '7b0f1c3e-2a4d-4c8e-9f1a-5d6e7f8a9b0c';

// Diberi cabang juga, supaya yang diuji benar-benar perannya.
const admin = await buatAkun(pool, { role: 'admin_pusat', id_store: 'cabang-tebet', nama_lengkap: 'Admin Pusat' });
const customer = await buatAkun(pool, { role: 'customer', id_store: 'cabang-tebet' });
const picTebet = await buatAkun(pool, { role: 'pic_cabang', id_store: 'cabang-tebet', nama_lengkap: 'Sari' });
const picCervino = await buatAkun(pool, { role: 'pic_cabang', id_store: 'cabang-cervino' });
const picTanpaCabang = await buatAkun(pool, { role: 'pic_cabang' });

beforeEach(() => pool.query('DELETE FROM daily_reports'));

const kirim = (method, path, akun, body) => {
  const req = request(app)[method](`/api/v1${path}`);
  if (akun) req.set('Authorization', akun.Authorization);
  return body ? req.send(body) : req;
};

const buka = (akun, tanggal = HARI_INI) => kirim('get', `/reports/closing?date=${tanggal}`, akun);
const buat = (akun, { tanggal = HARI_INI, closing = contohLaporan() } = {}) => (
  kirim('post', '/reports/opening', akun, { tanggal, closing })
);
const ubah = (akun, { id_report, versi }, closing = contohLaporan()) => (
  kirim('patch', `/reports/${id_report}/closing`, akun, { versi, closing })
);
const serahkan = (akun, { id_report, versi }) => (
  kirim('post', `/reports/${id_report}/submit`, akun, { versi })
);

// Laporan yang sudah terkirim, dipakai tes kunci dan revisi.
const laporanTerkirim = async (akun, opsi) => {
  const { body: { data } } = await buat(akun, opsi);
  const res = await serahkan(akun, data);
  assert.equal(res.status, 200);
  return res.body.data;
};

const ENDPOINT_PIC = [
  ['get', `/reports/closing?date=${HARI_INI}`],
  ['post', '/reports/opening'],
  ['patch', `/reports/${ID_ACAK}/closing`],
  ['post', `/reports/${ID_ACAK}/submit`],
];
const ENDPOINT_ADMIN = [
  ['get', '/admin/reports'],
  ['get', `/admin/reports/${ID_ACAK}`],
  ['patch', `/admin/reports/${ID_ACAK}/revision`],
];

test('semua endpoint laporan wajib login', async () => {
  for (const [method, path] of [...ENDPOINT_PIC, ...ENDPOINT_ADMIN]) {
    assert.equal((await kirim(method, path)).status, 401, `${method} ${path}`);
  }
});

test('endpoint PIC cuma untuk PIC, endpoint admin cuma untuk admin', async () => {
  for (const [method, path] of ENDPOINT_PIC) {
    for (const akun of [customer, admin]) {
      assert.equal((await kirim(method, path, akun)).status, 403, `${akun.role} ${method} ${path}`);
    }
  }
  for (const [method, path] of ENDPOINT_ADMIN) {
    for (const akun of [customer, picTebet]) {
      assert.equal((await kirim(method, path, akun)).status, 403, `${akun.role} ${method} ${path}`);
    }
  }
});

test('PIC tanpa cabang diberi tahu harus menghubungi admin', async () => {
  const res = await buka(picTanpaCabang);
  assert.equal(res.status, 403);
  assert.match(res.body.message, /belum terhubung ke cabang/);
});

test('laporan yang belum pernah diisi dikembalikan kosong', async () => {
  const res = await buka(picTebet);
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.data, {
    id_report: null,
    tanggal: HARI_INI,
    status: 'not_started',
    versi: null,
    closing: null,
    catatan_revisi: null,
    updated_at: null,
    submitted_at: null,
    sisa_kemarin: {},
    perlu_revisi: [],
  });
});

test('laporan bisa dibuat, diubah, lalu dikirim', async () => {
  const dibuat = await buat(picTebet);
  assert.equal(dibuat.status, 201);
  assert.equal(dibuat.body.data.versi, 1);

  const diubah = await ubah(picTebet, dibuat.body.data, contohLaporan((isi) => { isi.opening.staff = 'Sari'; }));
  assert.equal(diubah.status, 200);
  assert.equal(diubah.body.data.versi, 2);

  const dikirim = await serahkan(picTebet, diubah.body.data);
  assert.equal(dikirim.status, 200);
  assert.equal(dikirim.body.data.status, 'submitted');
  assert.ok(dikirim.body.data.submitted_at);

  const { data } = (await buka(picTebet)).body;
  assert.equal(data.status, 'submitted');
  assert.equal(data.closing.opening.staff, 'Sari');
  assert.equal(data.closing.stocks[0].initial, 50);
});

test('total di daftar admin dihitung server dari isi laporan', async () => {
  await laporanTerkirim(picTebet);
  const res = await kirim('get', '/admin/reports', admin);
  assert.equal(res.status, 200);

  const laporan = res.body.data.reports.find(({ branchId }) => branchId === 'cabang-tebet');
  assert.equal(laporan.date, HARI_INI);
  assert.equal(laporan.picName, 'Sari');
  assert.equal(laporan.status, 'submitted');
  assert.equal(laporan.orderCount, 6);
  assert.equal(laporan.revenue, 275000);
  assert.equal(laporan.expenses, 25000);

  const { closing, ...ringkasan } = (await kirim('get', `/admin/reports/${laporan.id}`, admin)).body.data;
  assert.deepEqual(ringkasan, laporan);
  assert.equal(closing.opening.staff, 'Budi');
});

test('daftar admin memuat semua cabang dan menandai yang belum mulai hari ini', async () => {
  await buat(picTebet);
  const { branches, reports } = (await kirim('get', '/admin/reports', admin)).body.data;
  const status = Object.fromEntries(reports.map(({ branchId, status: nilai }) => [branchId, nilai]));

  assert.deepEqual(branches.map(({ id }) => id).sort(), Object.keys(status).sort());
  assert.equal(status['cabang-tebet'], 'in_progress');
  assert.equal(status['cabang-cervino'], 'not_started');
  assert.equal(reports.find(({ branchId }) => branchId === 'cabang-tebet').revenue, null);

  // Halaman admin menolak daftar yang kolomnya tidak seragam.
  const kolom = reports.map((laporan) => Object.keys(laporan).sort().join());
  assert.equal(new Set(kolom).size, 1);
});

test('PIC tidak bisa melihat atau mengubah laporan cabang lain', async () => {
  const { data } = (await buat(picTebet)).body;

  assert.equal((await buka(picCervino)).body.data.id_report, null);
  assert.equal((await ubah(picCervino, data)).status, 404);
  assert.equal((await serahkan(picCervino, data)).status, 404);
  assert.equal((await buka(picTebet)).body.data.versi, 1);
});

test('satu cabang cuma punya satu laporan per tanggal', async () => {
  await buat(picTebet);
  const res = await buat(picTebet);
  assert.equal(res.status, 409);
  assert.match(res.body.message, /Muat ulang/);
});

test('isian dari perangkat lain tidak tertimpa', async () => {
  const { data } = (await buat(picTebet)).body;
  await ubah(picTebet, data, contohLaporan((isi) => { isi.opening.staff = 'HP pertama'; }));

  const res = await ubah(picTebet, data, contohLaporan((isi) => { isi.opening.staff = 'HP kedua'; }));
  assert.equal(res.status, 409);
  assert.match(res.body.message, /perangkat lain/);
  assert.equal((await serahkan(picTebet, data)).status, 409);
  assert.equal((await buka(picTebet)).body.data.closing.opening.staff, 'HP pertama');
});

test('laporan yang sudah dikirim terkunci', async () => {
  const laporan = await laporanTerkirim(picTebet);

  for (const res of [await ubah(picTebet, laporan), await serahkan(picTebet, laporan)]) {
    assert.equal(res.status, 409);
    assert.match(res.body.message, /sudah dikirim/);
  }
});

test('laporan yang belum lengkap tidak bisa dikirim', async () => {
  const { data } = (await buat(picTebet, {
    closing: contohLaporan((isi) => {
      isi.opening.time = '';
      isi.stockDeliveries = [];
      isi.stocks[2].actual = '';
      isi.stocks[1].reason = ' ';
      isi.deliveries[0].sales = '';
      isi.expenses[0].description = '';
    }),
  })).body;

  const res = await serahkan(picTebet, data);
  assert.equal(res.status, 422);
  const daftar = res.body.errors.join(' ');
  for (const pola of [/Jam toko/, /tidak ada kiriman/, /Stok akhir Beras/, /selisih .*Ayam/, /GoFood/, /pengeluaran/]) {
    assert.match(daftar, pola);
  }
  assert.equal((await buka(picTebet)).body.data.status, 'in_progress');
});

test('sisa kemarin diambil dari Closing kemarin dan bedanya wajib dijelaskan', async () => {
  await buat(picTebet, { tanggal: KEMARIN, closing: contohLaporan((isi) => { isi.stocks[0].actual = 48; }) });

  const { data } = (await buka(picTebet)).body;
  assert.deepEqual(data.sisa_kemarin, { lele: 48, ayam: 28, beras: 7.5 });

  const dibuat = (await buat(picTebet)).body.data;
  const ditolak = await serahkan(picTebet, dibuat);
  assert.equal(ditolak.status, 422);
  assert.match(ditolak.body.errors.join(' '), /catatan .*Lele/);

  const dijelaskan = await ubah(picTebet, dibuat, contohLaporan((isi) => {
    for (const stok of isi.stocks) stok.note = 'Tambahan dari freezer';
  }));
  assert.equal((await serahkan(picTebet, dijelaskan.body.data)).status, 200);
});

test('isian yang tidak masuk akal ditolak', async () => {
  const salah = [
    [(isi) => { isi.stocks[0].initial = -5; }, /Stok awal/],
    [(isi) => { isi.stockDeliveries[0].materialId = 'tidak-ada'; }, /bahan/i],
    [(isi) => { isi.stockDeliveries[0].quantity = 0; }, /kiriman/],
    [(isi) => { isi.orders[0].amount = 'banyak'; }, /pembayaran/],
    [(isi) => { isi.opening.time = '25:99'; }, /Jam/],
    [(isi) => { delete isi.orders; }, /orders/],
  ];

  for (const [rusak, pesan] of salah) {
    const res = await buat(picTebet, { closing: contohLaporan(rusak) });
    assert.equal(res.status, 400, JSON.stringify(res.body));
    assert.match(res.body.message, pesan);
  }
});

test('tanggal besok dan tanggal yang terlalu lama ditolak', async () => {
  for (const tanggal of [shiftDate(HARI_INI, 1), shiftDate(HARI_INI, -31), '2026-02-30', 'kemarin']) {
    assert.equal((await buat(picTebet, { tanggal })).status, 400, tanggal);
  }
  assert.equal((await buka(picTebet, 'kemarin')).status, 400);
});

test('field di luar format laporan tidak ikut tersimpan', async () => {
  await buat(picTebet, { closing: contohLaporan((isi) => { isi.status = 'submitted'; isi.orders[0].nomor = '0812'; }) });
  const { closing } = (await buka(picTebet)).body.data;
  assert.equal(closing.status, undefined);
  assert.equal(closing.orders[0].nomor, undefined);
});

test('admin bisa minta revisi dan PIC bisa mengirim ulang', async () => {
  const laporan = await laporanTerkirim(picTebet, { tanggal: KEMARIN });
  const minta = (catatan) => kirim('patch', `/admin/reports/${laporan.id_report}/revision`, admin, { catatan });

  assert.equal((await minta('  ')).status, 400);
  const diminta = await minta('Pengeluaran gas belum ada notanya');
  assert.equal(diminta.status, 200);
  assert.equal(diminta.body.data.status, 'needs_revision');
  assert.equal(diminta.body.data.revisionNote, 'Pengeluaran gas belum ada notanya');
  assert.equal((await minta('Sekali lagi')).status, 409);

  // PIC tahu dari laporan hari ini bahwa ada laporan lain yang harus diperbaiki.
  assert.deepEqual((await buka(picTebet)).body.data.perlu_revisi, [
    { tanggal: KEMARIN, catatan: 'Pengeluaran gas belum ada notanya' },
  ]);
  assert.deepEqual((await buka(picCervino)).body.data.perlu_revisi, []);

  const dibuka = (await buka(picTebet, KEMARIN)).body.data;
  assert.equal(dibuka.catatan_revisi, 'Pengeluaran gas belum ada notanya');
  const diperbaiki = await ubah(picTebet, dibuka, contohLaporan((isi) => { isi.expenses[0].amount = 30000; }));
  assert.equal(diperbaiki.body.data.status, 'needs_revision');

  const ulang = await serahkan(picTebet, diperbaiki.body.data);
  assert.equal(ulang.status, 200);
  assert.equal(ulang.body.data.catatan_revisi, null);
  const { reports } = (await kirim('get', '/admin/reports', admin)).body.data;
  const terbaru = reports.find(({ id }) => id === laporan.id_report);
  assert.equal(terbaru.expenses, 30000);
  assert.equal(terbaru.revisionNote, null);
});

test('laporan yang belum ada dijawab 404', async () => {
  for (const id of [ID_ACAK, `${HARI_INI}-cabang-cervino`]) {
    assert.equal((await kirim('get', `/admin/reports/${id}`, admin)).status, 404);
    assert.equal((await kirim('patch', `/admin/reports/${id}/revision`, admin, { catatan: 'Cek lagi' })).status, 404);
    assert.equal((await ubah(picTebet, { id_report: id, versi: 1 })).status, 404);
  }
});

test('akun nonaktif atau pindah cabang langsung berlaku tanpa menunggu token habis', async () => {
  // Satu cabang cuma boleh satu PIC, jadi pakai dua cabang yang masih kosong
  const pic = await buatAkun(pool, { role: 'pic_cabang', id_store: 'cabang-rusun' });
  const { data } = (await buat(pic)).body;

  await pool.query("UPDATE users SET id_store = 'cabang-kantin-graha-mandiri' WHERE id_user = $1", [pic.id_user]);
  assert.equal((await ubah(pic, data)).status, 404);

  await pool.query("UPDATE users SET status = 'inactive' WHERE id_user = $1", [pic.id_user]);
  assert.equal((await buka(pic)).status, 403);
});
