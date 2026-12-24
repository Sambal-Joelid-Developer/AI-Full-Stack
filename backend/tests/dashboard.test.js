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
const hari = (mundur) => shiftDate(HARI_INI, -mundur);

const admin = await buatAkun(pool, { role: 'admin_pusat', nama_lengkap: 'Admin Pusat' });
const picTebet = await buatAkun(pool, { role: 'pic_cabang', id_store: 'cabang-tebet', nama_lengkap: 'Sari' });
const picCervino = await buatAkun(pool, { role: 'pic_cabang', id_store: 'cabang-cervino', nama_lengkap: 'Doni' });
const customer = await buatAkun(pool, { role: 'customer' });

beforeEach(() => pool.query('DELETE FROM daily_reports'));

const simpan = async (akun, tanggal, ubah) => {
  const closing = contohLaporan((isi) => {
    // Stok awal contoh memang beda dari sisa kemarin, jadi diberi catatan.
    isi.stocks.forEach((stock) => { stock.note = 'Hitung ulang'; });
    ubah?.(isi);
  });
  const { body, status } = await kirim('post', '/reports/opening', akun, { tanggal, closing });
  assert.equal(status, 201, body.message);
  return body.data;
};
const serahkan = async (akun, tanggal, ubah) => {
  const { id_report, versi } = await simpan(akun, tanggal, ubah);
  const res = await kirim('post', `/reports/${id_report}/submit`, akun, { versi });
  assert.equal(res.status, 200, res.body.message);
  return id_report;
};
const ambil = async (path) => {
  const res = await kirim('get', path, admin);
  assert.equal(res.status, 200, res.body.message);
  return res.body.data;
};

test('angka admin cuma untuk admin', async () => {
  for (const path of ['/admin/dashboard', '/admin/recap', '/admin/recap/excel', '/admin/forecast']) {
    assert.equal((await kirim('get', path)).status, 401, path);
    for (const akun of [picTebet, customer]) {
      assert.equal((await kirim('get', path, akun)).status, 403, `${akun.role} ${path}`);
    }
  }
});

test('dashboard tanpa laporan menampilkan nol dan semua cabang belum mulai', async () => {
  const data = await ambil('/admin/dashboard');
  assert.equal(data.date, HARI_INI);
  assert.deepEqual(data.total, {
    sentReports: 0, orders: 0, ojolOrders: 0, direct: 0, ojol: 0, revenue: 0, expenses: 0, net: 0,
  });
  assert.equal(data.topExpense, null);
  assert.deepEqual(data.branches.map(({ name, status }) => [name, status]), [
    ['Cervino', 'not_started'], ['Sambal Joelid 2 Central Kitchen', 'not_started'], ['Rusun', 'not_started'], ['PSPT', 'not_started'],
  ]);
  assert.equal(data.week.length, 7);
  assert.equal(data.week.at(-1).date, HARI_INI);
});

test('dashboard cuma menjumlahkan laporan yang sudah terkirim', async () => {
  await serahkan(picTebet, HARI_INI);
  await simpan(picCervino, HARI_INI);
  const data = await ambil(`/admin/dashboard?date=${HARI_INI}`);

  assert.deepEqual(data.total, {
    sentReports: 1, orders: 6, ojolOrders: 4, direct: 125000, ojol: 150000, revenue: 275000, expenses: 25000, net: 250000,
  });
  assert.deepEqual(data.topExpense, { name: 'Gas', amount: 25000 });
  assert.deepEqual(data.week.at(-1), { date: HARI_INI, revenue: 275000, sentReports: 1 });

  const [cervino, , , tebet] = data.branches;
  assert.equal(cervino.status, 'in_progress');
  assert.equal(cervino.revenue, null);
  assert.equal(tebet.status, 'submitted');
  assert.equal(tebet.revenue, 275000);
  assert.deepEqual(tebet.pics, [{ name: 'Sari', phone: '081234567890' }]);
  assert.match(tebet.reportId, /^[\da-f-]{36}$/);
});

test('selisih stok ikut dilaporkan beserta alasannya', async () => {
  await serahkan(picTebet, HARI_INI);
  const { stockIssues } = await ambil('/admin/dashboard');
  assert.deepEqual(stockIssues, [
    { branchName: 'PSPT', material: 'Ayam', unit: 'potong', difference: -1, reason: '1 potong jatuh' },
  ]);
});

test('rekap menjumlahkan per cabang dan totalnya sama dengan dashboard', async () => {
  await serahkan(picTebet, HARI_INI);
  await serahkan(picTebet, hari(1));
  await serahkan(picCervino, HARI_INI, (isi) => { isi.expenses = []; });
  await simpan(picCervino, hari(1));

  const rekap = await ambil(`/admin/recap?from=${hari(1)}&to=${HARI_INI}`);
  assert.equal(rekap.days, 2);
  assert.equal(rekap.unfinished, 1);
  const tebet = rekap.rows.find(({ branchName }) => branchName === 'PSPT');
  assert.deepEqual(tebet, {
    branchId: 'cabang-tebet', branchName: 'PSPT', expectedReports: 2,
    sentReports: 2, orders: 12, ojolOrders: 8, direct: 250000, ojol: 300000, revenue: 550000, expenses: 50000, net: 500000,
    share: 550000 / 825000,
  });
  assert.equal(rekap.rows.length, 4);
  assert.equal(rekap.total.revenue, 825000);
  assert.equal(rekap.total.expectedReports, 8);
  assert.equal(rekap.daily.length, 3);

  const sehari = await ambil(`/admin/recap?from=${HARI_INI}&to=${HARI_INI}`);
  const { total } = await ambil('/admin/dashboard');
  for (const key of Object.keys(total)) assert.equal(sehari.total[key], total[key], key);
});

test('rekap stok: awal dari laporan pertama, sisa dari laporan terakhir', async () => {
  await serahkan(picTebet, hari(1));
  await serahkan(picTebet, HARI_INI, (isi) => {
    Object.assign(isi.stocks[0], { initial: '65', actual: '80' });
  });
  const { stocks } = await ambil(`/admin/recap?from=${hari(1)}&to=${HARI_INI}&branchId=cabang-tebet`);
  assert.equal(stocks.length, 1);
  assert.deepEqual(stocks[0].materials[0], {
    name: 'Lele', unit: 'ekor', initial: 50, incoming: 40, used: 10, remaining: 80,
  });
  assert.deepEqual(stocks[0].materials[2], {
    name: 'Beras', unit: 'kg', initial: 10, incoming: 0, used: 5, remaining: 7.5,
  });
});

test('rentang rekap diperiksa', async () => {
  for (const query of [`from=${HARI_INI}&to=${hari(1)}`, 'from=kemarin&to=besok', `from=${hari(200)}&to=${HARI_INI}`]) {
    assert.equal((await kirim('get', `/admin/recap?${query}`, admin)).status, 400, query);
  }
  assert.equal((await kirim('get', '/admin/recap?branchId=tidak-ada', admin)).status, 404);
});

test('angka di Excel sama dengan angka di halaman rekap', async () => {
  await serahkan(picTebet, HARI_INI);
  await serahkan(picCervino, hari(1));
  const query = `from=${hari(1)}&to=${HARI_INI}`;
  const { total, daily } = await ambil(`/admin/recap?${query}`);

  const res = await kirim('get', `/admin/recap/excel?${query}`, admin).buffer().parse((stream, done) => {
    const chunks = [];
    stream.on('data', (chunk) => chunks.push(chunk)).on('end', () => done(null, Buffer.concat(chunks)));
  });
  assert.equal(res.status, 200);
  assert.match(res.headers['content-type'], /spreadsheetml/);
  assert.match(res.headers['content-disposition'], new RegExp(`rekap-sambal-joelid-${hari(1)}-${HARI_INI}\\.xlsx`));

  const book = new ExcelJS.Workbook();
  await book.xlsx.load(res.body);
  assert.deepEqual(book.worksheets.map(({ name }) => name), ['Ringkasan', 'Harian', 'Stok']);
  const baris = [];
  book.getWorksheet('Ringkasan').eachRow((row) => baris.push(row.values));
  const barisTotal = baris.find((values) => values[1] === 'Total');
  assert.ok(barisTotal.includes(total.revenue));
  assert.ok(barisTotal.includes(total.expenses));
  assert.equal(book.getWorksheet('Harian').rowCount, daily.length + 1);
});

test('prediksi belum dihitung kalau laporannya kurang dari 7 hari', async () => {
  await serahkan(picCervino, hari(1));
  const data = await ambil('/admin/forecast?branchId=cabang-cervino');
  assert.equal(data.availableDays, 1);
  assert.equal(data.minimumDays, 7);
  assert.equal(data.ready, false);
  assert.deepEqual(data.materials, []);
});

test('prediksi memakai rata-rata pemakaian 28 hari dan menghitung saran kirim', async () => {
  for (let mundur = 7; mundur >= 1; mundur -= 1) {
    // Pemakaian lele 5 ekor per hari, kecuali sehari yang 12 ekor. Rata-ratanya 6 ekor.
    await serahkan(picCervino, hari(mundur), (isi) => {
      const pakai = mundur === 3 ? 12 : 5;
      Object.assign(isi.stocks[0], { initial: '10', actual: String(30 - pakai), reason: 'Dimasak lebih' });
      if (mundur === 1) Object.assign(isi.stocks[2], { initial: '3', actual: '0.5' });
    });
  }
  const data = await ambil('/admin/forecast');
  assert.equal(data.branchId, 'cabang-cervino');
  assert.equal(data.ready, true);
  assert.equal(data.lastReportDate, hari(1));

  // Yang paling banyak terpakai ditaruh di depan.
  assert.deepEqual(data.materials.map(({ name }) => name), ['Lele', 'Beras', 'Ayam']);
  const [lele, beras, ayam] = data.materials;
  assert.equal(lele.average, 6);
  assert.equal(lele.history.length, 14);
  assert.deepEqual(lele.history.at(-1), { date: HARI_INI, used: null });
  assert.deepEqual(lele.history.at(-2), { date: hari(1), used: 5 });
  assert.deepEqual(lele.forecast.map(({ date }) => date), [1, 2, 3, 4, 5, 6, 7].map((maju) => shiftDate(HARI_INI, maju)));
  assert.equal(lele.remaining, 25);
  assert.equal(lele.suggestion, 0);
  assert.equal(ayam.average, 2);
  // 2,5 kg dikurangi sisa 0,5 kg.
  assert.equal(beras.suggestion, 2);
  // Siapkan: rata-rata 6 ditambah cadangan 0,84 kali simpangan baku 2,65, dibulatkan ke atas.
  assert.deepEqual([lele.prepare, lele.oftenOut], [9, false]);
  assert.deepEqual([data.usesOldReports, data.date, data.from], [false, hari(-1), hari(7)]);
});

test('lonjakan yang sudah lewat 14 hari tidak ikut menaikkan cadangan', async () => {
  for (let mundur = 20; mundur >= 8; mundur -= 1) {
    const isi = contohLaporan();
    Object.assign(isi.stocks[0], { initial: '10', actual: mundur === 15 ? '0' : '25' });
    if (mundur !== 10) await pool.query("INSERT INTO daily_reports (id_store, tanggal, isi, status, submitted_at) VALUES ('cabang-cervino', $1, $2, 'submitted', NOW())", [hari(mundur), isi]);
  }
  const lele = (await ambil('/admin/forecast?branchId=cabang-cervino')).materials.find(({ name }) => name === 'Lele');
  // 11 hari terpakai 5, sehari 30. Cadangannya nol karena 14 hari terakhir pemakaiannya rata.
  assert.deepEqual([lele.average, lele.prepare], [7.1, 8]);
});

test('cabang yang lama tidak mengirim laporan memakai 28 laporan terakhirnya', async () => {
  // Laporan lebih dari 30 hari ke belakang tidak bisa dibuat lewat form, jadi dimasukkan langsung.
  for (let mundur = 60; mundur >= 53; mundur -= 1) {
    await pool.query(
      "INSERT INTO daily_reports (id_store, tanggal, isi, status, submitted_at) VALUES ('cabang-cervino', $1, $2, 'submitted', NOW())",
      [hari(mundur), contohLaporan()],
    );
  }
  const data = await ambil('/admin/forecast?branchId=cabang-cervino');
  assert.deepEqual([data.ready, data.usesOldReports, data.availableDays], [true, true, 0]);
  assert.deepEqual([data.from, data.lastReportDate, data.date], [hari(60), hari(53), hari(52)]);
  const [lele] = data.materials;
  assert.equal(lele.history.at(-1).date, hari(53));
  assert.equal(lele.forecast[0].date, hari(52));
});

test('prediksi cabang yang tidak ada ditolak', async () => {
  assert.equal((await kirim('get', '/admin/forecast?branchId=tidak-ada', admin)).status, 404);
});

test('detail laporan untuk admin berisi semua langkah', async () => {
  const id = await serahkan(picTebet, HARI_INI);
  const { closing } = await ambil(`/admin/reports/${id}`);
  assert.equal(closing.opening.staff, 'Budi');
  assert.equal(closing.orders.length, 2);
  const daftar = await ambil('/admin/reports');
  assert.equal('closing' in daftar.reports.find((report) => report.id === id), false);
});
