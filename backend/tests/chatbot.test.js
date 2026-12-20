import assert from 'node:assert/strict';
import { after, beforeEach, test } from 'node:test';
import { setTimeout as tunggu } from 'node:timers/promises';
import { buatKlien } from './helpers/client.js';
import { startTestApp } from './helpers/testApp.js';
import { buatAkun } from './helpers/users.js';

const { app, pool, stop } = await startTestApp();
after(stop);
const kirim = buatKlien(app);
const admin = await buatAkun(pool, { role: 'admin_pusat', nama_lengkap: 'Rina Admin' });
const GOFOOD = 'https://gofood.link/a/tes123';
await pool.query("UPDATE stores SET gofood_url = $1 WHERE id_store = 'cabang-cervino'", [GOFOOD]);
await pool.query("UPDATE store_menu SET price_idr = 21500 WHERE id_store = 'cabang-cervino' AND id_menu_item = 3");
await pool.query("UPDATE store_menu SET is_available = false WHERE id_store = 'cabang-rusun' AND id_menu_item = 3");

// Tiruan layanan AI. Yang dites: apa yang dikirim ke sana dan apa yang dilakukan dengan jawabannya.
let keAi;
let jawabanAi;
globalThis.fetch = async (url, { headers, body }) => {
  assert.equal(url, 'https://ai.tes/v1/chat/completions');
  keAi.push({ headers, body: JSON.parse(body) });
  return jawabanAi();
};
const jawab = (balasan, butuh_admin = false) => () => ({
  ok: true, status: 200, json: async () => ({ choices: [{ message: { content: JSON.stringify({ balasan, butuh_admin }) } }] }),
});

beforeEach(async () => {
  await pool.query('DELETE FROM wa_conversations');
  keAi = [];
  jawabanAi = jawab('Lele goreng ada, Kak.');
  Object.assign(process.env, { AI_API_KEY: 'kunci-ai-tes', AI_BASE_URL: 'https://ai.tes/v1', AI_MODEL: 'model-tes', CHATBOT_DELAY_MS: '0' });
});

const masuk = async (isi, { no_whatsapp = '081211112222', nama = 'Bima Saputra' } = {}) => {
  const res = await kirim('post', '/admin/whatsapp/simulation', admin, { nama, no_whatsapp, isi });
  assert.equal(res.status, 201, res.body.message);
  return res.body.data.id;
};
const inbox = async () => (await kirim('get', '/admin/whatsapp', admin)).body.data;
const percakapan = async (id) => (await inbox()).conversations.find((item) => item.id === id);
const isiChat = async (id) => (await kirim('get', `/admin/whatsapp/${id}/messages`, admin)).body.data;
const ubah = (id, body) => kirim('patch', `/admin/whatsapp/${id}`, admin, body);
// AI menjawab setelah webhook selesai, jadi tes menunggu sampai jumlah pesannya sesuai.
const tungguPesan = async (id, jumlah) => {
  for (let i = 0; i < 100; i += 1) {
    const pesan = await isiChat(id);
    if (pesan.length >= jumlah && pesan.every(({ status }) => status !== 'sending')) return pesan;
    await tunggu(20);
  }
  throw new Error(`Pesan tidak sampai ${jumlah}.`);
};
const pastikanDiam = async (id, jumlah) => {
  await tunggu(200);
  assert.equal((await isiChat(id)).length, jumlah);
};

test('AI menjawab dari data menu dan cabang yang sebenarnya', async () => {
  const id = await masuk('Lele goreng ada?');
  const pesan = await tungguPesan(id, 2);
  assert.deepEqual([pesan[1].text, pesan[1].fromAi, pesan[1].adminName, pesan[1].status], ['Lele goreng ada, Kak.', true, null, 'simulated']);
  const data = await percakapan(id);
  assert.equal(data.mode, 'ai');
  assert.equal(data.needsReply, false);
  assert.equal((await inbox()).bot, true);

  const [{ headers, body }] = keAi;
  assert.equal(headers.Authorization, 'Bearer kunci-ai-tes');
  assert.equal(body.model, 'model-tes');
  const aturan = body.messages[0].content;
  assert.match(aturan, /Cervino/);
  assert.ok(aturan.includes(GOFOOD));
  assert.match(aturan, /Ayam.*Rp21\.500 \(Cervino\)/);
  assert.match(aturan, /Ayam.*habis di Rusun/);
  assert.deepEqual(body.messages.at(-1), { role: 'user', content: 'Lele goreng ada?' });
});

test('nama dan nomor pelanggan tidak dikirim ke AI', async () => {
  const id = await masuk('Halo, Bima di sini. Ada sambal?');
  await tungguPesan(id, 2);
  const terkirim = JSON.stringify(keAi);
  for (const rahasia of [/bima/i, /saputra/i, /81211112222/]) assert.doesNotMatch(terkirim, rahasia);
});

test('pesan berisi nomor HP, alamat, atau data diri tidak dikirim ke AI dan langsung diserahkan ke admin', async () => {
  const contoh = [
    'Hubungi 0812-3456-7890 ya', 'Nomor saya +62 812 3456 7890', 'email saya budi@contoh.com',
    'Alamat saya di Tebet Timur', 'nama saya Budi', 'atas nama Budi', 'Antar ke Jl. Melati No. 12', 'kirim ke RT 03 RW 05',
  ];
  for (const [i, isi] of contoh.entries()) {
    const id = await masuk(isi, { no_whatsapp: `08120000${100 + i}` });
    await tungguPesan(id, 2);
    assert.equal((await percakapan(id)).mode, 'menunggu', isi);
  }
  assert.equal(keAi.length, 0);

  // Pesan lama yang berisi data diri juga tidak ikut saat AI diaktifkan lagi.
  const id = await masuk('Alamat saya di Tebet Timur');
  await tungguPesan(id, 2);
  await ubah(id, { mode: 'ai' });
  await masuk('Ada es teh?');
  await tungguPesan(id, 4);
  assert.equal(keAi.length, 1);
  assert.doesNotMatch(JSON.stringify(keAi[0].body.messages.slice(1)), /Tebet Timur/);
});

test('pertanyaan biasa yang mirip data diri tetap dijawab AI', async () => {
  for (const [i, isi] of ['Alamat cabang Cervino di mana?', 'Cabang yang di jalan apa saja?', 'Harga 10000 dapat apa?', 'nama menunya apa saja?'].entries()) {
    await tungguPesan(await masuk(isi, { no_whatsapp: `08120000${200 + i}` }), 2);
  }
  assert.equal(keAi.length, 4);
});

test('minta bicara dengan orang langsung diserahkan ke admin', async () => {
  const id = await masuk('Saya mau bicara sama admin');
  const pesan = await tungguPesan(id, 2);
  assert.equal(keAi.length, 0);
  assert.match(pesan[1].text, /admin/i);
  const data = await percakapan(id);
  assert.equal(data.mode, 'menunggu');
  assert.equal(data.needsReply, true);

  await masuk('Halo?');
  await pastikanDiam(id, 3);
});

test('AI yang tidak tahu jawabannya menyerahkan ke admin', async () => {
  jawabanAi = jawab('Kurang tahu, Kak.', true);
  const id = await masuk('Bisa pesan katering 200 orang?');
  const pesan = await tungguPesan(id, 2);
  assert.doesNotMatch(pesan[1].text, /Kurang tahu/);
  assert.equal((await percakapan(id)).mode, 'menunggu');
});

test('harga, link, jam, dan nomor yang tidak ada di data tidak pernah sampai ke pelanggan', async () => {
  for (const [i, karangan] of [
    'Ayamnya Rp99.000, Kak.', 'Totalnya 123.000 ya.', 'Cuma 99 ribu, Kak.', 'Pesan di https://gofood.link/palsu',
    'Kami buka jam 9 pagi.', 'Buka 09.00-21.00 WIB.', 'Hubungi 081234567890.', '   ',
    // Linknya asli, tapi tanpa nama cabang pelanggan bisa salah pesan ke cabang lain.
    `Pesan di ${GOFOOD} ya, Kak.`, `Untuk cabang Rusun, pesan di ${GOFOOD}.`,
  ].entries()) {
    jawabanAi = jawab(karangan);
    const id = await masuk('Tanya dong', { no_whatsapp: `08120000${300 + i}` });
    const pesan = await tungguPesan(id, 2);
    assert.equal((await percakapan(id)).mode, 'menunggu', karangan);
    assert.notEqual(pesan[1].text, karangan);
  }
  jawabanAi = jawab(`Di Cervino ayamnya Rp21.500. Pesan di ${GOFOOD}.`);
  const id = await masuk('Ayam di Cervino?', { no_whatsapp: '081200000999' });
  assert.match((await tungguPesan(id, 2))[1].text, /21\.500/);
  assert.equal((await percakapan(id)).mode, 'ai');
});

test('layanan AI yang mati, habis jatah, atau jawabannya rusak diserahkan ke admin', async () => {
  for (const [i, gagal] of [
    () => { throw new TypeError('fetch failed'); },
    () => new Response('{}', { status: 429, headers: { 'retry-after': '3600' } }),
    () => new Response('{}', { status: 401 }),
    () => ({ ok: true, status: 200, json: async () => ({ choices: [{ message: { content: 'bukan json' } }] }) }),
    () => ({ ok: true, status: 200, json: async () => ({}) }),
  ].entries()) {
    jawabanAi = gagal;
    const id = await masuk('Ada lele?', { no_whatsapp: `08120000${400 + i}` });
    await tungguPesan(id, 2);
    assert.equal((await percakapan(id)).mode, 'menunggu');
  }
});

test('gangguan sesaat di layanan AI dicoba sekali lagi sebelum menyerah', async () => {
  const gagalSesaat = [
    () => new Response('{}', { status: 429, headers: { 'retry-after': '0' } }),
    () => new Response('{"error":{"code":"json_validate_failed"}}', { status: 400 }),
  ];
  for (const [i, gagal] of gagalSesaat.entries()) {
    keAi = [];
    jawabanAi = () => (keAi.length === 1 ? gagal() : jawab('Lele ada, Kak.')());
    const id = await masuk('Ada lele?', { no_whatsapp: `08120000${500 + i}` });
    assert.equal((await tungguPesan(id, 2))[1].text, 'Lele ada, Kak.');
    assert.equal((await percakapan(id)).mode, 'ai');
    assert.equal(keAi.length, 2);
  }

  // Masih gagal juga: berhenti di percobaan kedua. Jatah harian habis: tidak perlu ditunggu.
  for (const [i, [jeda, jumlah]] of [['0', 2], ['3600', 1]].entries()) {
    keAi = [];
    jawabanAi = () => new Response('{}', { status: 429, headers: { 'retry-after': jeda } });
    const id = await masuk('Ada lele?', { no_whatsapp: `08120000${510 + i}` });
    await tungguPesan(id, 2);
    assert.equal((await percakapan(id)).mode, 'menunggu');
    assert.equal(keAi.length, jumlah);
  }
});

test('begitu admin membalas, AI diam sampai diaktifkan lagi', async () => {
  const id = await masuk('Ada lele?');
  await tungguPesan(id, 2);
  assert.equal((await kirim('post', `/admin/whatsapp/${id}/messages`, admin, { isi: 'Saya bantu ya, Kak.' })).status, 201);
  assert.equal((await percakapan(id)).mode, 'admin');
  await masuk('Oke');
  await pastikanDiam(id, 4);
  assert.equal((await percakapan(id)).needsReply, true);

  assert.equal((await ubah(id, { mode: 'ai' })).body.data.mode, 'ai');
  await masuk('Ada tempe?');
  await tungguPesan(id, 6);
  assert.equal((await ubah(id, { mode: 'ngawur' })).status, 400);
});

test('percakapan yang ditandai selesai dijawab AI lagi saat pelanggan kembali', async () => {
  const id = await masuk('Mau bicara dengan admin');
  await tungguPesan(id, 2);
  await ubah(id, { selesai: true });
  assert.equal((await percakapan(id)).mode, 'ai');
  await masuk('Ada lele?');
  assert.equal((await tungguPesan(id, 4))[3].fromAi, true);
});

test('admin yang membalas saat AI sedang berpikir tidak ditimpa jawaban AI', async () => {
  let lepas;
  const tertahan = new Promise((resolve) => { lepas = resolve; });
  jawabanAi = async () => { await tertahan; return jawab('Jawaban telat.')(); };
  const id = await masuk('Ada lele?');
  for (let i = 0; i < 100 && !keAi.length; i += 1) await tunggu(10);
  await kirim('post', `/admin/whatsapp/${id}/messages`, admin, { isi: 'Ada, Kak.' });
  lepas();
  await pastikanDiam(id, 2);
});

test('beberapa pesan beruntun dijawab sekali', async () => {
  process.env.CHATBOT_DELAY_MS = '150';
  const id = await masuk('Halo');
  await masuk('Mau tanya');
  await masuk('Ada lele?');
  await tungguPesan(id, 4);
  await tunggu(300);
  assert.equal(keAi.length, 1);
  assert.equal((await isiChat(id)).length, 4);
  assert.deepEqual(keAi[0].body.messages.slice(1).map(({ content }) => content), ['Halo', 'Mau tanya', 'Ada lele?']);
});

test('dua bot yang saling membalas berhenti sendiri', async () => {
  const id = await masuk('Halo');
  await tungguPesan(id, 2);
  await pool.query(
    `INSERT INTO wa_messages (id_conversation, arah, isi, status, dari_ai)
     SELECT $1, 'keluar', 'Halo', 'simulated', true FROM generate_series(1, 9)`, [id],
  );
  await masuk('Halo juga');
  await pastikanDiam(id, 12);
  assert.equal((await percakapan(id)).mode, 'menunggu');
});

test('tanpa AI_API_KEY inbox tetap jalan seperti biasa', async () => {
  delete process.env.AI_API_KEY;
  const id = await masuk('Ada lele?');
  await pastikanDiam(id, 1);
  assert.equal((await inbox()).bot, false);
  assert.equal((await percakapan(id)).needsReply, true);
});

test('selama panel WhatsApp luar dipakai, AI diam dan alamat panelnya cuma dikirim ke admin', async () => {
  process.env.WHATSAPP_PANEL_URL = ' https://panel.tes \n';
  try {
    const id = await masuk('Ada lele?');
    await pastikanDiam(id, 1);
    assert.equal(keAi.length, 0);
    assert.deepEqual(await inbox(), {
      connected: true, missing: [], problem: null, bot: false, panelUrl: 'https://panel.tes', conversations: [],
    });
    const pelanggan = await buatAkun(pool, { role: 'customer' });
    const res = await kirim('get', '/admin/whatsapp', pelanggan);
    assert.equal(res.status, 403);
    assert.doesNotMatch(JSON.stringify(res.body), /panel\.tes/);
  } finally {
    delete process.env.WHATSAPP_PANEL_URL;
  }
  assert.equal((await inbox()).panelUrl, null);
  assert.equal((await inbox()).conversations.length, 1);
});
