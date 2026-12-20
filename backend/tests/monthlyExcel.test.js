import assert from 'node:assert/strict';
import { after, beforeEach, test } from 'node:test';
import ExcelJS from 'exceljs';
import { getOperationalDate, shiftDate } from '../src/utils/reportDate.js';
import { buatKlien } from './helpers/client.js';
import { contohLaporan } from './helpers/report.js';
import { startTestApp } from './helpers/testApp.js';
import { buatAkun } from './helpers/users.js';

const { app, pool, stop } = await startTestApp();
after(stop);
const kirim = buatKlien(app);

const HARI_INI = getOperationalDate();
const BULAN = HARI_INI.slice(0, 7);
const TAB = String(Number(HARI_INI.slice(8)));
const ALAMAT = '/admin/recap/excel/monthly';

const admin = await buatAkun(pool, { role: 'admin_pusat' });
const pic = await buatAkun(pool, { role: 'pic_cabang', id_store: 'cabang-tebet' });

beforeEach(() => pool.query('DELETE FROM daily_reports'));

const menu = (id, name, qty, unitPrice) => ({ id, menuItemId: null, name, qty, unitPrice, subtotal: qty * unitPrice });
const buatLaporan = async (ubah = () => {}) => {
  const closing = contohLaporan((isi) => {
    isi.orders[0].items = [
      menu('menu-5', 'Lele', 3, 15000), menu('menu-3', 'Ayam', 1, 20000), menu('menu-1', 'Nasi Putih', 4, 5000), menu('menu-25', 'Mie Goreng Joelid', 2, 12000),
    ];
    ubah(isi);
  });
  const { body, status } = await kirim('post', '/reports/opening', pic, { tanggal: HARI_INI, closing });
  assert.equal(status, 201, body.message);
  return body.data;
};
const serahkan = async (ubah) => {
  const { id_report, versi } = await buatLaporan(ubah);
  const res = await kirim('post', `/reports/${id_report}/submit`, pic, { versi });
  assert.equal(res.status, 200, res.body.message);
};
const unduh = async (query = `month=${BULAN}&branchId=cabang-tebet`) => {
  const res = await kirim('get', `${ALAMAT}?${query}`, admin).buffer().parse((stream, done) => {
    const chunks = [];
    stream.on('data', (chunk) => chunks.push(chunk)).on('end', () => done(null, Buffer.concat(chunks)));
  });
  assert.equal(res.status, 200);
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(res.body);
  return { book, headers: res.headers };
};

const isi = (cell) => (cell.formula ? cell.result : cell.value);
// Satu baris sebagai objek { judul kolom: isi }, dicari dari judul kolom B dan isi kolom B.
const baris = (sheet, judul, nama) => {
  let kepala;
  let hasil;
  sheet.eachRow((row) => {
    if (isi(row.getCell(2)) === judul) kepala = row.values;
    else if (kepala && !hasil && isi(row.getCell(2)) === nama) hasil = row;
  });
  assert.ok(hasil, `${nama} tidak ada di tabel ${judul}`);
  return Object.fromEntries(kepala.map((label, index) => [label, isi(hasil.getCell(index))]).filter(([, value]) => value !== null && value !== undefined));
};
const uang = (sheet) => {
  const hasil = {};
  sheet.eachRow((row) => row.eachCell((cell, column) => {
    if (typeof cell.value === 'string' && typeof isi(row.getCell(column + 1)) === 'number') hasil[cell.value] = isi(row.getCell(column + 1));
  }));
  return hasil;
};

test('satu file berisi semua tanggal di bulan itu, satu tab per hari', async () => {
  await serahkan();
  const { book, headers } = await unduh();
  const akhir = Number(shiftDate(`${shiftDate(`${BULAN}-01`, 31).slice(0, 7)}-01`, -1).slice(8));
  assert.deepEqual(book.worksheets.map(({ name }) => name), Array.from({ length: akhir }, (_, index) => String(index + 1)));
  assert.match(headers['content-disposition'], new RegExp(`laporan-pspt-${BULAN}\\.xlsx`));
  assert.match(String(book.getWorksheet(TAB).getCell('B1').value), /PSPT/);
  assert.match(String(book.getWorksheet('1').getCell('B2').value), /^[A-Z][a-z]+, 1 [A-Z][a-z]+ \d{4}$/);
});

test('tabel customer mengikuti urutan menu di catatan lama', async () => {
  await serahkan();
  const sheet = (await unduh()).book.getWorksheet(TAB);
  assert.deepEqual(sheet.getRow(3).values.slice(1, 9), ['NO', 'NAMA CUSTOMER', 'NASI', 'N JERUK', 'AYAM', 'NILA', 'LELE', 'BANDENG']);
  assert.deepEqual(baris(sheet, 'NAMA CUSTOMER', 'Bima'), {
    NO: 1, 'NAMA CUSTOMER': 'Bima', NASI: 4, AYAM: 1, LELE: 3, 'MIE GORENG JOELID': 2, JENIS: 'Bungkus', BAYAR: 'Tunai', TOTAL: 85000,
  });
  // Pesanan lama yang belum punya rincian menu tetap masuk.
  assert.equal(baris(sheet, 'NAMA CUSTOMER', 'Dina').LELE, 2);
  const total = baris(sheet, 'NAMA CUSTOMER', 'TOTAL');
  assert.deepEqual([total.NASI, total.LELE, total.TOTAL], [6, 5, 125000]);
});

test('tabel komoditi menghitung terpakai, terjual, dan sisanya', async () => {
  await serahkan();
  const sheet = (await unduh()).book.getWorksheet(TAB);
  const ambil = (nama) => { const { NO, ...lain } = baris(sheet, 'NAMA KOMODITI', nama); return lain; };
  assert.deepEqual(ambil('LELE'), {
    'NAMA KOMODITI': 'LELE', 'STOK AWAL': 50, 'TAMBAHAN 1': 15, 'TAMBAHAN 2': 5, 'STOK AKHIR': 65, TERPAKAI: 5, 'ONLINE / LAIN': 0, TERJUAL: 5, HARGA: 15000, TOTAL: 75000,
  });
  const ayam = ambil('AYAM');
  assert.deepEqual([ayam.TERPAKAI, ayam['ONLINE / LAIN'], ayam.TERJUAL, ayam.KETERANGAN], [2, 1, 1, '1 potong jatuh']);
  assert.deepEqual(ambil('BERAS (KG)'), { 'NAMA KOMODITI': 'BERAS (KG)', 'STOK AWAL': 10, 'STOK AKHIR': 7.5, TERPAKAI: 2.5 });
  assert.equal(ambil('MIE GORENG JOELID').TOTAL, 24000);
  // Nasi 6 x 5.000, Lele 5 x 15.000, Ayam 1 x 20.000, Mie 2 x 12.000. Beras tidak ikut karena satuannya beda.
  const total = ambil('TOTAL');
  assert.deepEqual([total['STOK AWAL'], total.TERPAKAI, total.TERJUAL, total.TOTAL], [80, 7, 14, 149000]);
});

test('uang di bawah tabel sama dengan halaman rekap', async () => {
  await serahkan((isiLaporan) => { isiLaporan.expenses.push({ id: 'b2', description: 'Gaji harian', amount: '50000' }); });
  const { total } = (await kirim('get', `/admin/recap?from=${BULAN}-01&to=${HARI_INI}`, admin)).body.data;
  const angka = uang((await unduh()).book.getWorksheet(TAB));
  assert.deepEqual([angka.QRIS, angka.CASH, angka.TRANSFER, angka.GOFOOD], [40000, 85000, 0, 150000]);
  assert.deepEqual([angka.GAJI, angka.BELANJA], [50000, 25000]);
  assert.deepEqual([angka.PEMASUKAN, angka.PENGELUARAN, angka.BERSIH], [total.revenue, total.expenses, total.net]);
});

test('laporan salinan catatan lama yang cara bayar dan jamnya tidak dicatat tetap cocok totalnya', async () => {
  await serahkan((isiLaporan) => { isiLaporan.orders[1].payment = 'Tidak dicatat'; });
  await pool.query(`UPDATE daily_reports SET isi = jsonb_set(isi, '{opening,time}', '""')`);
  const sheet = (await unduh()).book.getWorksheet(TAB);
  const angka = uang(sheet);
  assert.deepEqual([angka.QRIS, angka.CASH, angka['TIDAK DICATAT'], angka.PEMASUKAN], [0, 85000, 40000, 275000]);
  assert.equal(sheet.getCell('C2').value, 'Petugas: Budi');
});

test('laporan yang belum dikirim tidak ikut angkanya', async () => {
  await buatLaporan();
  const sheet = (await unduh()).book.getWorksheet(TAB);
  const teks = JSON.stringify(sheet.getSheetValues());
  assert.match(teks, /belum dikirim PIC/);
  assert.doesNotMatch(teks, /Bima|85000/);
});

test('bulan dan cabang diperiksa dulu, dan hanya untuk admin', async () => {
  assert.equal((await kirim('get', `${ALAMAT}?month=2026-13&branchId=cabang-tebet`, admin)).status, 400);
  assert.equal((await kirim('get', `${ALAMAT}?month=${BULAN}`, admin)).status, 400);
  assert.equal((await kirim('get', `${ALAMAT}?month=${BULAN}&branchId=tidak-ada`, admin)).status, 404);
  assert.equal((await kirim('get', `${ALAMAT}?month=${BULAN}&branchId=cabang-tebet`, pic)).status, 403);
});
