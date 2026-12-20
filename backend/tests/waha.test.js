import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { after, beforeEach, test } from 'node:test';
import request from 'supertest';
import { buatKlien } from './helpers/client.js';
import { startTestApp } from './helpers/testApp.js';
import { buatAkun } from './helpers/users.js';

const { app, pool, stop } = await startTestApp();
after(stop);
const kirim = buatKlien(app);
const admin = await buatAkun(pool, { role: 'admin_pusat', nama_lengkap: 'Rina Admin' });

const ENV = {
  WAHA_BASE_URL: 'http://waha.tes/', WAHA_API_KEY: 'kunci-tes', WAHA_WEBHOOK_SECRET: 'rahasia-tes', WAHA_SESSION_NAME: 'sesi-tes',
};
const WEBHOOK = '/api/v1/whatsapp/waha';
const NOMOR = '6281211112222';
const LID = '111122223333444@lid';

// Tiruan server WAHA. jawaban[path] boleh diganti tiap tes: [status, isi] atau fungsi yang melempar error.
let keWaha;
let jawaban;
globalThis.fetch = async (url, { method = 'GET', headers, body } = {}) => {
  const path = decodeURIComponent(url.replace('http://waha.tes', ''));
  keWaha.push({ method, path, headers, body: body && JSON.parse(body) });
  const isi = jawaban[path];
  if (typeof isi === 'function') return isi();
  const [status, data] = isi ?? [404, { message: 'Not Found' }];
  return { ok: status < 400, status, json: async () => data };
};
const terkirim = (path) => keWaha.filter((item) => item.path === path);

beforeEach(async () => {
  await pool.query('DELETE FROM wa_conversations');
  keWaha = [];
  jawaban = {
    '/api/sessions/sesi-tes': [200, { name: 'sesi-tes', status: 'WORKING' }],
    '/api/sendText': [201, { id: `true_${NOMOR}@c.us_BALASAN1` }],
    '/api/sendSeen': [201, {}],
    [`/api/sesi-tes/lids/${LID}`]: [200, { lid: LID, pn: `${NOMOR}@c.us` }],
  };
  Object.assign(process.env, ENV);
});

const pesan = (lain = {}) => ({
  id: `false_${NOMOR}@c.us_MASUK1`, timestamp: Math.floor(Date.now() / 1000), from: `${NOMOR}@c.us`, fromMe: false,
  body: 'Cervino buka jam berapa?', hasMedia: false, _data: { notifyName: 'Bima' }, ...lain,
});
const dariWaha = (payload, { event = 'message', session = 'sesi-tes', secret = ENV.WAHA_WEBHOOK_SECRET, signature } = {}) => {
  const body = JSON.stringify({ event, session, payload });
  return request(app).post(WEBHOOK).set('Content-Type', 'application/json')
    .set('X-Webhook-Hmac', signature ?? createHmac('sha512', secret).update(body).digest('hex'))
    .send(body);
};
const terima = async (payload, pilihan) => assert.equal((await dariWaha(payload, pilihan)).status, 200);
const inbox = async () => (await kirim('get', '/admin/whatsapp', admin)).body.data;
const satuPercakapan = async () => (await inbox()).conversations[0];
const isiPercakapan = async (id) => (await kirim('get', `/admin/whatsapp/${id}/messages`, admin)).body.data;
const balas = (id, isi = 'Buka jam 10 pagi, Kak.') => kirim('post', `/admin/whatsapp/${id}/messages`, admin, { isi });

test('kiriman tanpa tanda tangan WAHA yang benar ditolak', async () => {
  assert.equal((await dariWaha(pesan(), { secret: 'tebakan' })).status, 401);
  assert.equal((await dariWaha(pesan(), { signature: '' })).status, 401);
  delete process.env.WAHA_WEBHOOK_SECRET;
  assert.equal((await dariWaha(pesan(), { secret: '' })).status, 401);
  assert.equal((await pool.query('SELECT 1 FROM wa_conversations')).rowCount, 0);
});

test('pesan pelanggan lewat WAHA masuk ke inbox satu kali walau dikirim ulang', async () => {
  await terima(pesan());
  await terima(pesan());
  const { connected, problem, conversations } = await inbox();
  assert.equal(connected, true);
  assert.equal(problem, null);
  assert.equal(conversations.length, 1);
  const [percakapan] = conversations;
  assert.deepEqual(
    [percakapan.phone, percakapan.name, percakapan.unread, percakapan.simulated, percakapan.lastMessage.text],
    [NOMOR, 'Bima', 1, false, 'Cervino buka jam berapa?'],
  );
});

test('nama pelanggan terbaca dari semua mesin WAHA', async () => {
  for (const [i, _data] of [{ notifyName: 'Bima' }, { pushName: 'Bima' }, { Info: { PushName: 'Bima' } }].entries()) {
    await terima(pesan({ id: `false_62812000${i}@c.us_M${i}`, from: `62812000${i}@c.us`, _data }));
  }
  assert.deepEqual((await inbox()).conversations.map(({ name }) => name), ['Bima', 'Bima', 'Bima']);
});

test('grup, status, pesan sendiri, pesan kosong, dan sesi lain diabaikan', async () => {
  await terima(pesan({ from: '12036304@g.us', id: 'false_12036304@g.us_A_628@c.us' }));
  await terima(pesan({ from: 'status@broadcast' }));
  await terima(pesan({ fromMe: true }));
  await terima(pesan({ body: '' }));
  await terima(pesan(), { session: 'sesi-lain' });
  await terima(pesan(), { event: 'message.any' });
  await terima({ status: 'WORKING' }, { event: 'session.status' });
  assert.deepEqual((await inbox()).conversations, []);
});

test('foto dan lokasi tetap tercatat', async () => {
  await terima(pesan({ body: 'Pesanan saya kurang', hasMedia: true, media: { mimetype: 'image/jpeg' } }));
  await terima(pesan({ id: `false_${NOMOR}@c.us_M2`, body: '', hasMedia: true, media: { mimetype: 'audio/ogg; codecs=opus' } }));
  await terima(pesan({ id: `false_${NOMOR}@c.us_M3`, body: '', hasMedia: true, media: { mimetype: 'application/pdf' } }));
  await terima(pesan({ id: `false_${NOMOR}@c.us_M4`, body: '', location: { latitude: '-6.2', longitude: '106.8' } }));
  const isi = await isiPercakapan((await satuPercakapan()).id);
  assert.deepEqual(isi.map(({ type, text }) => [type, text]), [
    ['image', 'Pesanan saya kurang'], ['audio', ''], ['document', ''], ['location', ''],
  ]);
});

test('nomor yang disamarkan WhatsApp dicari dulu nomor aslinya', async () => {
  await terima(pesan({ from: LID, id: `false_${LID}_MASUK1` }));
  const percakapan = await satuPercakapan();
  assert.equal(percakapan.phone, NOMOR);

  // Nomornya tidak diketahui WAHA: percakapan tetap masuk dan tetap bisa dibalas.
  jawaban['/api/sesi-tes/lids/999988887777666@lid'] = [200, { lid: '999988887777666@lid', pn: null }];
  await terima(pesan({ from: '999988887777666@lid', id: 'false_999988887777666@lid_MASUK2', _data: {} }));
  const samar = (await inbox()).conversations.find(({ phone }) => phone !== NOMOR);
  assert.equal(samar.phone, '999988887777666@lid');
  assert.equal((await balas(samar.id)).body.data.status, 'sent');
  assert.equal(terkirim('/api/sendText').at(-1).body.chatId, '999988887777666@lid');
});

test('balasan admin dikirim lewat WAHA, tanpa batas 24 jam', async () => {
  await terima(pesan({ timestamp: Math.floor(Date.now() / 1000) - 30 * 3600 }));
  const percakapan = await satuPercakapan();
  assert.equal(percakapan.canReply, true);
  assert.equal(percakapan.replyUntil, null);

  const res = await balas(percakapan.id, '  Buka jam 10 pagi, Kak.  ');
  assert.equal(res.status, 201, res.body.message);
  assert.equal(res.body.data.status, 'sent');
  assert.equal(res.body.data.adminName, 'Rina Admin');
  const [permintaan] = terkirim('/api/sendText');
  assert.equal(permintaan.method, 'POST');
  assert.equal(permintaan.headers['X-Api-Key'], 'kunci-tes');
  assert.deepEqual(permintaan.body, {
    session: 'sesi-tes', chatId: `${NOMOR}@c.us`, text: 'Buka jam 10 pagi, Kak.', linkPreview: false,
  });
});

test('status balasan mengikuti kabar WAHA, apa pun bentuk ID dari mesinnya', async () => {
  await terima(pesan());
  const { id } = await satuPercakapan();
  const terakhir = async () => (await isiPercakapan(id)).at(-1);
  const ack = (kunci, ackName, chat = `${NOMOR}@c.us`) => (
    terima({ id: `true_${chat}_${kunci}`, from: chat, fromMe: true, ackName }, { event: 'message.ack' })
  );

  await balas(id);
  await ack('BALASAN1', 'PENDING');
  assert.equal((await terakhir()).status, 'sent');
  await ack('BALASAN1', 'DEVICE', LID);
  assert.equal((await terakhir()).status, 'delivered');
  await ack('BALASAN1', 'READ');
  await ack('BALASAN1', 'SERVER');
  assert.equal((await terakhir()).status, 'read');

  for (const [kunci, dikirim] of [
    ['WEBJS1', { id: { _serialized: `true_${NOMOR}@c.us_WEBJS1` } }], ['NOWEB1', { key: { id: 'NOWEB1' } }],
  ]) {
    jawaban['/api/sendText'] = [201, dikirim];
    await balas(id);
    await ack(kunci, 'ERROR');
    assert.equal((await terakhir()).status, 'failed', kunci);
    assert.match((await terakhir()).failReason, /gagal/i);
  }
});

test('balasan yang gagal memberi tahu penyebabnya', async () => {
  await terima(pesan());
  const { id } = await satuPercakapan();
  for (const [isi, alasan] of [
    [[401, {}], /WAHA_API_KEY/], [[422, {}], /sesi/i], [[500, {}], /kode 500/],
    [() => { throw new TypeError('fetch failed'); }, /tidak bisa dihubungi/i],
  ]) {
    jawaban['/api/sendText'] = isi;
    const { body } = await balas(id);
    assert.equal(body.data.status, 'failed');
    assert.match(body.data.failReason, alasan);
  }
});

test('membuka percakapan menandai pesannya sudah dibaca', async () => {
  await terima(pesan());
  const { id } = await satuPercakapan();
  assert.equal((await kirim('post', `/admin/whatsapp/${id}/read`, admin)).status, 200);
  assert.equal((await satuPercakapan()).unread, 0);
  assert.deepEqual(terkirim('/api/sendSeen')[0].body, { session: 'sesi-tes', chatId: `${NOMOR}@c.us` });
});

test('inbox menyebutkan masalah kalau WAHA mati atau nomornya belum di-scan', async () => {
  for (const [isi, masalah] of [
    [[200, { status: 'SCAN_QR_CODE' }], /scan qr/i], [[200, { status: 'STOPPED' }], /STOPPED/],
    [[404, {}], /sesi-tes/], [[401, {}], /WAHA_API_KEY/], [[525, {}], /belum bisa dibuka dari internet \(kode 525\)/],
    [() => { throw new TypeError('fetch failed'); }, /WAHA_BASE_URL/],
  ]) {
    jawaban['/api/sessions/sesi-tes'] = isi;
    const data = await inbox();
    assert.equal(data.connected, true);
    assert.match(data.problem, masalah);
    assert.ok(!data.problem.includes('kunci-tes'));
  }
});

test('pengaturan WAHA yang belum lengkap tetap memakai simulasi', async () => {
  delete process.env.WAHA_SESSION_NAME;
  const data = await inbox();
  assert.equal(data.connected, false);
  assert.deepEqual(data.missing, ['WAHA_SESSION_NAME']);
  assert.equal(data.problem, null);
  assert.equal(keWaha.length, 0);
});
