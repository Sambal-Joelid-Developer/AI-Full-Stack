import assert from 'node:assert/strict';
import { after, beforeEach, test } from 'node:test';
import { CERVINO_HISTORY } from '../src/data/cervinoHistory.js';
import { summarizeStock } from '../src/services/stockSummaryService.js';
import { MODEL_MENUS } from '../src/utils/modelHistory.js';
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
const admin = await buatAkun(pool, { role: 'admin_pusat', nama_lengkap: 'Rina Admin' });
const pic = await buatAkun(pool, { role: 'pic_cabang', id_store: 'cabang-cervino', nama_lengkap: 'Doni' });

// Tiruan layanan tim AI. Bentuk jawabannya mengikuti docs/KONTRAK_API.md di repo mereka.
let keAi;
let prediksi;
let narasi;
let keGroq;
let groq;
const jawab = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });
globalThis.fetch = async (url, { headers, body }) => {
  const isi = JSON.parse(body);
  if (url.startsWith('https://groq.tes')) {
    keGroq.push({ url, headers, body: isi });
    return groq(isi);
  }
  const path = url.replace('https://ai.tes', '');
  keAi.push({ path, headers, body: isi });
  return path === '/api/v1/forecast' ? prediksi(isi) : narasi(isi);
};
const hasilModel = ({ tanggal, hari_habis_14: habis }, ubah = {}) => jawab({
  cabang: 'Cervino', tanggal, versi_model: 'v2', target_layanan: 0.8, fallback: false, alasan_fallback: null, narasi: null,
  hasil: MODEL_MENUS.map(({ code }, index) => ({
    komoditas: code, prediksi: 10.26 + index, saran_stok: 12 + index, sering_habis: habis[code] >= 3,
    sumber: ['badak', 'the_tawar'].includes(code) ? 'baseline' : 'model', catatan: null,
  })),
  ...ubah,
});

const jawabGroq = (ringkasan, rekomendasi = []) => jawab({ choices: [{ message: { content: JSON.stringify({ ringkasan, rekomendasi }) } }] });

let nomor = 0;
beforeEach(async () => {
  await pool.query('DELETE FROM daily_reports');
  keAi = [];
  prediksi = hasilModel;
  narasi = ({ cabang, tanggal }) => jawab({
    ringkasan: 'Nasi Putih paling banyak terpakai.', rekomendasi: ['Siapkan Nasi Putih lebih dulu.'], cabang, tanggal, sumber: 'gemini', model: 'gemini-3.5-flash-lite',
  });
  keGroq = [];
  groq = () => jawabGroq('Nasi Putih paling banyak terpakai.', ['Siapkan Nasi Putih lebih dulu.']);
  nomor += 1;
  // Kunci dibedakan tiap tes supaya hasil yang tersimpan dari tes sebelumnya tidak terpakai.
  Object.assign(process.env, { AI_SERVICE_URL: 'https://ai.tes/', AI_SERVICE_API_KEY: `kunci-tes-${nomor}`, AI_API_KEY: 'kunci-groq', AI_BASE_URL: 'https://groq.tes/v1' });
});

const minta = (query = '?branchId=cabang-cervino', akun = admin) => kirim('get', `/admin/forecast/model${query}`, akun);
const ambil = async (query) => {
  const res = await minta(query);
  assert.equal(res.status, 200, res.body.message);
  return res.body.data;
};

// Laporan cabang yang mencatat 30 menu model, masing-masing terpakai 4.
const laporanLengkap = async (tanggal, buang = [], cabang = 'cabang-cervino') => {
  const isi = contohLaporan((closing) => {
    closing.stocks = MODEL_MENUS.filter(({ code }) => !buang.includes(code)).map(({ code, name }) => ({
      id: code, name, unit: 'porsi', initial: '10', note: '', actual: code === 'ati' ? '0' : '6', reason: '',
    }));
    closing.stockDeliveries = [];
  });
  await pool.query(
    "INSERT INTO daily_reports (id_store, id_user, tanggal, isi, status, submitted_at) VALUES ($4, $1, $2, $3, 'submitted', NOW())",
    [pic.id_user, tanggal, isi, cabang],
  );
};

test('catatan Cervino lengkap: 30 menu, 184 hari, tanpa bolong', () => {
  assert.equal(MODEL_MENUS.length, 30);
  assert.deepEqual(Object.keys(CERVINO_HISTORY.menus).sort(), MODEL_MENUS.map(({ code }) => code).sort());
  assert.equal(shiftDate(CERVINO_HISTORY.from, 183), CERVINO_HISTORY.to);
  for (const { used } of Object.values(CERVINO_HISTORY.menus)) assert.equal(used.length, 184);
  assert.equal(CERVINO_HISTORY.onlineCustomers.length, 184);
});

test('prediksi model cuma untuk admin', async () => {
  assert.equal((await kirim('get', '/admin/forecast/model')).status, 401);
  assert.equal((await minta('', pic)).status, 403);
  assert.equal(keAi.length, 0);
});

test('model dipanggil dari server dengan catatan Cervino yang berurutan', async () => {
  const data = await ambil();
  const [{ path, headers, body }] = keAi;
  assert.equal(path, '/api/v1/forecast');
  assert.equal(headers['X-API-Key'], process.env.AI_SERVICE_API_KEY);
  assert.deepEqual([body.cabang, body.tanggal, body.target_layanan], ['Cervino', '2026-11-01', 0.8]);
  assert.equal(body.riwayat_komoditas.length, 184 * 30);
  assert.deepEqual(body.riwayat_komoditas.find(({ tanggal, komoditas }) => tanggal === '2026-05-01' && komoditas === 'ayam'), {
    tanggal: '2026-05-01', komoditas: 'ayam', pemakaian: 41, harga: 20000, is_synthetic: 0, is_spike: 0,
  });
  assert.equal(body.riwayat_komoditas.filter(({ is_synthetic }) => is_synthetic).length, 480);
  assert.equal(body.riwayat_komoditas.filter(({ is_spike }) => is_spike).length, 9);
  assert.deepEqual(body.riwayat_harian[0], { tanggal: '2026-05-01', pelanggan_online: 16 });
  assert.equal(body.hari_habis_14.n_jeruk, 5);

  assert.deepEqual([data.source, data.date, data.from, data.to], ['records', '2026-11-01', '2026-05-01', '2026-10-31']);
  assert.deepEqual([data.modelVersion, data.usesModel, data.reportDays, data.requiredDays], ['v2', true, 0, 28]);
  assert.deepEqual([data.totalRows, data.estimatedRows], [5520, 480]);
  assert.equal(data.items.length, 30);
  // Diurutkan dari yang paling banyak harus disiapkan.
  assert.deepEqual(data.items.map(({ suggestion }) => suggestion), data.items.map(({ suggestion }) => suggestion).toSorted((a, b) => b - a));
  const nasi = data.items.find(({ name }) => name === 'Nasi Putih');
  assert.deepEqual([nasi.fromModel, nasi.oftenOut], [true, false]);
  assert.equal(data.items.find(({ name }) => name === 'Sarsaparilla Badak').fromModel, false);
  // Kunci dan alamat layanan tidak boleh sampai ke browser.
  assert.doesNotMatch(JSON.stringify(data), /kunci-tes|ai\.tes/);
});

test('ringkasan Gemini dibuat dari hasil model dengan nama menu yang dikenal', async () => {
  const data = await ambil();
  assert.deepEqual(data.summary, { text: 'Nasi Putih paling banyak terpakai.', recommendations: ['Siapkan Nasi Putih lebih dulu.'], source: 'gemini' });
  assert.equal(keGroq.length, 0);
  const { path, body } = keAi[1];
  assert.equal(path, '/api/v1/narasi');
  assert.deepEqual(Object.keys(body).sort(), ['cabang', 'hasil', 'tanggal']);
  assert.ok(body.hasil.some(({ komoditas }) => komoditas === 'Es Teh Manis'));
  assert.ok(!body.hasil.some(({ komoditas }) => komoditas === 'the_manis'));
});

test('prediksi tetap tampil walau semua ringkasannya gagal', async () => {
  groq = () => jawab({}, 401);
  narasi = () => jawab({ error: { kode: 'SERVICE_UNAVAILABLE', pesan: 'mati' } }, 500);
  const data = await ambil();
  assert.equal(data.items.length, 30);
  assert.equal(data.summary, null);
});

test('hasil yang sama tidak diminta dua kali ke layanan AI', async () => {
  const pertama = await ambil();
  assert.deepEqual(await ambil(), pertama);
  assert.equal(keAi.length, 2);
});

test('kalau layanan AI memakai cadangan, halaman diberi tahu dan hasilnya tidak disimpan', async () => {
  groq = () => jawab({}, 401);
  prediksi = (isi) => hasilModel(isi, { fallback: true, alasan_fallback: 'RuntimeError' });
  assert.equal((await ambil()).usesModel, false);
  prediksi = hasilModel;
  assert.equal((await ambil()).usesModel, true);
});

test('laporan website dipakai begitu 28 hari berurutan mencatat 30 menu', async () => {
  for (let mundur = 28; mundur >= 1; mundur -= 1) await laporanLengkap(hari(mundur));
  const data = await ambil();
  assert.deepEqual([data.source, data.date, data.from, data.to, data.reportDays], ['reports', HARI_INI, hari(28), hari(1), 28]);
  const { body } = keAi[0];
  assert.equal(body.riwayat_komoditas.length, 28 * 30);
  assert.deepEqual(body.riwayat_komoditas.find(({ komoditas }) => komoditas === 'ayam'), {
    tanggal: hari(28), komoditas: 'ayam', pemakaian: 4, harga: 20000, is_synthetic: 0, is_spike: 0,
  });
  assert.equal(body.hari_habis_14.ati, 14);
  // Nama staf, pelanggan, dan nominal di laporan tidak ikut terkirim.
  assert.doesNotMatch(JSON.stringify(keAi), /Budi|Bima|Dina|85000/);
});

test('laporan yang bolong atau menunya kurang belum dipakai', async () => {
  for (let mundur = 28; mundur >= 1; mundur -= 1) await laporanLengkap(hari(mundur), mundur === 4 ? ['toge'] : []);
  const data = await ambil();
  assert.equal(data.source, 'records');
  assert.equal(data.reportDays, 3);
});

// Menghapus kunci layanan tim AI: halaman cukup memakai AI_API_KEY yang sama dengan chatbot.
const tanpaLayanan = () => { delete process.env.AI_SERVICE_API_KEY; };

test('tanpa kunci layanan tim AI dan tanpa laporan, angkanya dari rata-rata catatan Cervino dan ringkasannya dari AI_API_KEY', async () => {
  tanpaLayanan();
  const data = await ambil();
  assert.equal(keAi.length, 0);
  assert.deepEqual([data.source, data.usesModel, data.modelVersion, data.date, data.items.length], ['records', false, null, '2026-11-01', 30]);

  // Rata-rata 28 hari, ditambah cadangan 0,84 kali simpangan baku 14 hari untuk angka Siapkan (aturan cadangan tim AI).
  const { used } = CERVINO_HISTORY.menus.ayam;
  const rata = (isi) => isi.reduce((total, nilai) => total + nilai, 0) / isi.length;
  const akhir = used.slice(-14);
  const simpangan = Math.sqrt(akhir.reduce((total, nilai) => total + (nilai - rata(akhir)) ** 2, 0) / 13);
  const ayam = data.items.find(({ name }) => name === 'Ayam');
  assert.equal(ayam.prediction, Math.round(rata(used.slice(-28)) * 10) / 10);
  assert.equal(ayam.suggestion, Math.ceil(rata(used.slice(-28)) + 0.84 * simpangan));
  assert.equal(data.items.find(({ name }) => name === 'Nutrisari Jeruk').oftenOut, true);

  assert.deepEqual(data.summary, { text: 'Nasi Putih paling banyak terpakai.', recommendations: ['Siapkan Nasi Putih lebih dulu.'], source: 'ai' });
  const [{ url, headers, body }] = keGroq;
  assert.equal(url, 'https://groq.tes/v1/chat/completions');
  assert.equal(headers.Authorization, 'Bearer kunci-groq');
  assert.match(body.messages.at(-1).content, /Nasi Putih/);
  assert.doesNotMatch(JSON.stringify(data), /kunci-groq|groq\.tes/);
});

test('kunci layanan tim AI yang ditolak tidak membuat halaman gagal', async () => {
  prediksi = () => jawab({ error: { kode: 'TIDAK_BERWENANG' } }, 401);
  const data = await ambil();
  assert.deepEqual([data.usesModel, data.items.length, data.summary.source], [false, 30, 'ai']);
});

test('ringkasan yang memuat angka karangan dibuang', async () => {
  tanpaLayanan();
  groq = () => jawabGroq('Siapkan 98765 porsi.');
  // Cabang lain dulu belum pernah diringkas, jadi hasil tersimpan dari tes sebelumnya tidak terpakai.
  for (let mundur = 8; mundur >= 1; mundur -= 1) await laporanLengkap(hari(mundur), [], 'cabang-rusun');
  const data = await ambil('?branchId=cabang-rusun');
  assert.equal(data.summary, null);
  assert.equal(keGroq.length, 2);
});

test('klaim yang tidak didukung data dibuang', async () => {
  const fakta = (tambahan) => ({
    cabang: 'Uji', paling_dibutuhkan: [{ menu: 'Tahu', perkiraan_terpakai: 60, siapkan: 70 }], ...tambahan,
  });
  const coba = async (kalimat, tambahan) => {
    groq = () => jawabGroq('Tahu paling banyak dibutuhkan.', [kalimat]);
    return summarizeStock(fakta(tambahan));
  };
  assert.equal(await coba('Pantau Tahu karena sering habis.'), null);
  assert.equal(await coba('Tahu masih cukup.', { masih_cukup: ['Peda'] }), null);
  assert.equal((await coba('Peda masih cukup, tidak perlu dikirim.', { masih_cukup: ['Peda'] })).source, 'ai');
});

test('semua cabang mendapat perkiraan per menu dan ringkasan AI dari laporannya sendiri', async () => {
  const kosong = await ambil('?branchId=cabang-tebet');
  assert.deepEqual([kosong.items, kosong.branchName, kosong.summary], [[], 'PSPT', null]);
  assert.equal(keGroq.length, 0);

  for (let mundur = 8; mundur >= 1; mundur -= 1) await laporanLengkap(hari(mundur), [], 'cabang-tebet');
  const data = await ambil('?branchId=cabang-tebet');
  assert.deepEqual([data.source, data.usesModel, data.summary.source], ['reports', false, 'ai']);
  assert.deepEqual([data.date, data.from, data.to], [hari(-1), hari(8), hari(1)]);
  assert.equal(data.items.length, 30);
  assert.deepEqual(data.items[0], { name: 'Ati', prediction: 10, suggestion: 10, oftenOut: true, fromModel: false });
  assert.equal(keAi.length, 0);
  // Nama staf, pelanggan, dan nominal tidak ikut terkirim.
  assert.match(JSON.stringify(keGroq), /PSPT/);
  assert.doesNotMatch(JSON.stringify(keGroq), /Budi|Bima|Dina|85000/);
  assert.equal((await minta('?branchId=tidak-ada')).status, 404);
});

test('Cervino memakai laporan website walau menunya tidak lengkap 30, sama seperti cabang lain', async () => {
  tanpaLayanan();
  for (let mundur = 8; mundur >= 1; mundur -= 1) await laporanLengkap(hari(mundur), ['badak']);
  const data = await ambil();
  assert.deepEqual([data.source, data.date, data.items.length], ['reports', hari(-1), 29]);
});

test('tanpa AI_API_KEY pun prediksinya tetap tampil', async () => {
  tanpaLayanan();
  delete process.env.AI_API_KEY;
  for (let mundur = 28; mundur >= 1; mundur -= 1) await laporanLengkap(hari(mundur));
  const data = await ambil();
  assert.deepEqual([data.items.length, data.summary, keGroq.length], [30, null, 0]);
});

test('spasi atau baris baru yang ikut tersalin di kunci dibuang', async () => {
  const kunci = process.env.AI_SERVICE_API_KEY;
  process.env.AI_SERVICE_API_KEY = `  ${kunci}\n`;
  await ambil();
  assert.equal(keAi[0].headers['X-API-Key'], kunci);
});
