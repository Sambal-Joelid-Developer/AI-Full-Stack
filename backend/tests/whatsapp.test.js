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
const pic = await buatAkun(pool, { role: 'pic_cabang', id_store: 'cabang-tebet' });
const customer = await buatAkun(pool, { role: 'customer' });

const ENV = {
  WA_PHONE_NUMBER_ID: '1055', WA_ACCESS_TOKEN: 'token-tes', WA_APP_SECRET: 'rahasia-tes', WA_VERIFY_TOKEN: 'verifikasi-tes',
};
const WEBHOOK = '/api/v1/whatsapp/webhook';
const NOMOR = '6281211112222';
const ID_ACAK = '7b0f1c3e-2a4d-4c8e-9f1a-5d6e7f8a9b0c';

// Tiruan server Meta. Yang dites di sini cuma permintaan yang kita kirim ke sana.
let keMeta;
let jawabanMeta;
globalThis.fetch = async (url, { headers, body }) => {
  keMeta.push({ url, headers, body: JSON.parse(body) });
  return jawabanMeta();
};
const balasMeta = (status, data) => () => ({ ok: status < 400, status, json: async () => data });

const sambungkan = () => Object.assign(process.env, ENV);
const putuskan = () => Object.keys(ENV).forEach((key) => { delete process.env[key]; });

beforeEach(async () => {
  await pool.query('DELETE FROM wa_conversations');
  keMeta = [];
  jawabanMeta = balasMeta(200, { messages: [{ id: 'wamid.balasan' }] });
  sambungkan();
});

const detik = (jamLalu = 0) => String(Math.floor(Date.now() / 1000) - jamLalu * 3600);
const pesanMasuk = ({ id = 'wamid.1', isi = 'Halo, Cervino buka jam berapa?', jamLalu, from = NOMOR, nama = 'Bima', ...lain } = {}) => ({
  metadata: { phone_number_id: ENV.WA_PHONE_NUMBER_ID },
  contacts: [{ profile: { name: nama }, wa_id: from }],
  messages: [{ from, id, timestamp: detik(jamLalu), type: 'text', text: { body: isi }, ...lain }],
});
const statusPesan = (status, lain = {}) => ({
  metadata: { phone_number_id: ENV.WA_PHONE_NUMBER_ID },
  statuses: [{ id: 'wamid.balasan', status, timestamp: detik(), recipient_id: NOMOR, ...lain }],
});

const dariMeta = (value, { secret = ENV.WA_APP_SECRET, signature } = {}) => {
  const body = JSON.stringify({ object: 'whatsapp_business_account', entry: [{ id: '1', changes: [{ field: 'messages', value }] }] });
  const tandaTangan = signature ?? `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`;
  return request(app).post(WEBHOOK).set('Content-Type', 'application/json').set('X-Hub-Signature-256', tandaTangan).send(body);
};
const terima = async (value) => assert.equal((await dariMeta(value)).status, 200);

const inbox = async () => (await kirim('get', '/admin/whatsapp', admin)).body.data;
const satuPercakapan = async () => (await inbox()).conversations[0];
const isiPercakapan = async (id) => (await kirim('get', `/admin/whatsapp/${id}/messages`, admin)).body.data;
const balas = (id, isi = 'Buka jam 10 pagi, Kak.') => kirim('post', `/admin/whatsapp/${id}/messages`, admin, { isi });

test('inbox cuma untuk admin', async () => {
  const endpoint = [
    ['get', '/admin/whatsapp'], ['get', `/admin/whatsapp/${ID_ACAK}/messages`], ['post', `/admin/whatsapp/${ID_ACAK}/messages`],
    ['post', `/admin/whatsapp/${ID_ACAK}/read`], ['patch', `/admin/whatsapp/${ID_ACAK}`], ['post', '/admin/whatsapp/simulation'],
  ];
  for (const [method, path] of endpoint) {
    assert.equal((await kirim(method, path)).status, 401, `${method} ${path}`);
    for (const akun of [pic, customer]) assert.equal((await kirim(method, path, akun)).status, 403, `${akun.role} ${path}`);
  }
});

test('verifikasi webhook membalas challenge kalau tokennya cocok', async () => {
  const cek = (token) => request(app).get(WEBHOOK).query({
    'hub.mode': 'subscribe', 'hub.verify_token': token, 'hub.challenge': '1158201444',
  });
  const cocok = await cek(ENV.WA_VERIFY_TOKEN);
  assert.equal(cocok.status, 200);
  assert.equal(cocok.text, '1158201444');
  assert.equal((await cek('salah')).status, 403);
  putuskan();
  assert.equal((await cek('')).status, 403);
});

test('kiriman tanpa tanda tangan Meta yang benar ditolak', async () => {
  assert.equal((await dariMeta(pesanMasuk(), { secret: 'tebakan' })).status, 401);
  assert.equal((await dariMeta(pesanMasuk(), { signature: 'sha256=abc' })).status, 401);
  assert.equal((await dariMeta(pesanMasuk(), { signature: '' })).status, 401);
  putuskan();
  assert.equal((await dariMeta(pesanMasuk(), { secret: '' })).status, 401);
  sambungkan();
  assert.deepEqual((await inbox()).conversations, []);
});

test('pesan pelanggan masuk ke inbox sebagai belum dibaca', async () => {
  await terima(pesanMasuk());
  await terima(pesanMasuk({ id: 'wamid.2', isi: 'Sama harga lelenya?' }));
  const { connected, conversations } = await inbox();
  assert.equal(connected, true);
  assert.equal(conversations.length, 1);

  const [percakapan] = conversations;
  assert.equal(percakapan.name, 'Bima');
  assert.equal(percakapan.phone, NOMOR);
  assert.equal(percakapan.unread, 2);
  assert.equal(percakapan.needsReply, true);
  assert.equal(percakapan.lastMessage.text, 'Sama harga lelenya?');
  assert.deepEqual((await isiPercakapan(percakapan.id)).map(({ direction, text }) => [direction, text]), [
    ['masuk', 'Halo, Cervino buka jam berapa?'], ['masuk', 'Sama harga lelenya?'],
  ]);
});

test('pesan yang dikirim ulang Meta tidak tercatat dua kali', async () => {
  await terima(pesanMasuk());
  await terima(pesanMasuk());
  const { id, unread } = await satuPercakapan();
  assert.equal(unread, 1);
  assert.equal((await isiPercakapan(id)).length, 1);
});

test('pesan untuk nomor lain di akun Meta yang sama diabaikan', async () => {
  await terima({ ...pesanMasuk(), metadata: { phone_number_id: 'nomor-lain' } });
  assert.deepEqual((await inbox()).conversations, []);
});

test('foto dan jenis pesan lain tetap tercatat', async () => {
  await terima(pesanMasuk({ type: 'image', text: undefined, image: { caption: 'Pesanan saya kurang' } }));
  await terima(pesanMasuk({ id: 'wamid.2', type: 'audio', text: undefined, audio: { id: 'x' } }));
  const pesan = await isiPercakapan((await satuPercakapan()).id);
  assert.deepEqual(pesan.map(({ type, text }) => [type, text]), [['image', 'Pesanan saya kurang'], ['audio', '']]);
});

test('balasan admin dikirim ke WhatsApp dan dicatat atas nama admin', async () => {
  await terima(pesanMasuk());
  const { id } = await satuPercakapan();
  const res = await balas(id, '  Buka jam 10 pagi, Kak.  ');
  assert.equal(res.status, 201, res.body.message);
  assert.equal(res.body.data.status, 'sent');
  assert.equal(res.body.data.adminName, 'Rina Admin');

  assert.equal(keMeta.length, 1);
  assert.match(keMeta[0].url, /^https:\/\/graph\.facebook\.com\/v\d+\.0\/1055\/messages$/);
  assert.equal(keMeta[0].headers.Authorization, 'Bearer token-tes');
  assert.deepEqual(keMeta[0].body, {
    messaging_product: 'whatsapp', recipient_type: 'individual', to: `+${NOMOR}`, type: 'text',
    text: { preview_url: false, body: 'Buka jam 10 pagi, Kak.' },
  });

  const percakapan = await satuPercakapan();
  assert.equal(percakapan.needsReply, false);
  assert.equal(percakapan.unread, 0);
  assert.equal((await balas(id, '   ')).status, 400);
});

test('status terkirim dan dibaca mengikuti kabar dari Meta, tidak pernah mundur', async () => {
  await terima(pesanMasuk());
  const { id } = await satuPercakapan();
  await balas(id);
  const statusTerakhir = async () => (await isiPercakapan(id)).at(-1).status;

  await terima(statusPesan('delivered'));
  assert.equal(await statusTerakhir(), 'delivered');
  await terima(statusPesan('read'));
  await terima(statusPesan('sent'));
  assert.equal(await statusTerakhir(), 'read');
});

test('pesan yang ditolak WhatsApp ditandai gagal dengan alasannya', async () => {
  await terima(pesanMasuk());
  const { id } = await satuPercakapan();
  jawabanMeta = balasMeta(400, { error: { code: 131047, message: 'Re-engagement message' } });
  const ditolak = await balas(id);
  assert.equal(ditolak.status, 201);
  assert.equal(ditolak.body.data.status, 'failed');
  assert.match(ditolak.body.data.failReason, /24 jam/);

  jawabanMeta = () => { throw new TypeError('fetch failed'); };
  const putus = await balas(id);
  assert.equal(putus.body.data.status, 'failed');
  assert.match(putus.body.data.failReason, /tidak bisa dihubungi/i);

  jawabanMeta = balasMeta(200, { messages: [{ id: 'wamid.balasan' }] });
  await balas(id);
  await terima(statusPesan('failed', { errors: [{ code: 131026, title: 'Message undeliverable' }] }));
  assert.equal((await isiPercakapan(id)).at(-1).status, 'failed');
  assert.equal((await satuPercakapan()).needsReply, true);
});

test('lewat 24 jam dari pesan terakhir pelanggan, balasan bebas ditolak', async () => {
  await terima(pesanMasuk({ jamLalu: 25 }));
  const percakapan = await satuPercakapan();
  assert.equal(percakapan.canReply, false);
  const res = await balas(percakapan.id);
  assert.equal(res.status, 409);
  assert.match(res.body.message, /24 jam/);
  assert.equal(keMeta.length, 0);

  await terima(pesanMasuk({ id: 'wamid.2', jamLalu: 23 }));
  assert.equal((await satuPercakapan()).canReply, true);
});

test('membuka percakapan menandai pesannya sudah dibaca di WhatsApp pelanggan', async () => {
  await terima(pesanMasuk());
  const { id } = await satuPercakapan();
  assert.equal((await kirim('post', `/admin/whatsapp/${id}/read`, admin)).status, 200);
  assert.equal((await satuPercakapan()).unread, 0);
  assert.deepEqual(keMeta.at(-1).body, { messaging_product: 'whatsapp', status: 'read', message_id: 'wamid.1' });
});

test('percakapan bisa ditandai selesai, diberi catatan, dan terbuka lagi saat pelanggan menulis', async () => {
  await terima(pesanMasuk());
  const { id } = await satuPercakapan();
  const res = await kirim('patch', `/admin/whatsapp/${id}`, admin, { selesai: true, catatan: 'Sudah ditelepon' });
  assert.equal(res.status, 200, res.body.message);
  assert.equal(res.body.data.done, true);
  assert.equal(res.body.data.note, 'Sudah ditelepon');
  assert.equal(res.body.data.needsReply, false);
  assert.equal((await kirim('patch', `/admin/whatsapp/${id}`, admin, {})).status, 400);

  await terima(pesanMasuk({ id: 'wamid.2', isi: 'Kak?' }));
  const percakapan = await satuPercakapan();
  assert.equal(percakapan.done, false);
  assert.equal(percakapan.note, 'Sudah ditelepon');
});

test('percakapan yang tidak ada dijawab 404', async () => {
  for (const id of [ID_ACAK, 'bukan-uuid']) {
    assert.equal((await kirim('get', `/admin/whatsapp/${id}/messages`, admin)).status, 404);
    assert.equal((await balas(id)).status, 404);
    assert.equal((await kirim('post', `/admin/whatsapp/${id}/read`, admin)).status, 404);
    assert.equal((await kirim('patch', `/admin/whatsapp/${id}`, admin, { selesai: true })).status, 404);
  }
});

test('sebelum nomor tersambung, inbox bisa dicoba lewat simulasi tanpa mengirim apa pun', async () => {
  putuskan();
  const awal = await inbox();
  assert.equal(awal.connected, false);
  assert.deepEqual(awal.missing, Object.keys(ENV));

  const res = await kirim('post', '/admin/whatsapp/simulation', admin, { nama: 'Bima', no_whatsapp: '081211112222', isi: 'Tes' });
  assert.equal(res.status, 201, res.body.message);
  const percakapan = await satuPercakapan();
  assert.equal(percakapan.phone, NOMOR);
  assert.equal(percakapan.simulated, true);

  const balasan = await balas(percakapan.id);
  assert.equal(balasan.body.data.status, 'simulated');
  await kirim('post', `/admin/whatsapp/${percakapan.id}/read`, admin);
  assert.equal(keMeta.length, 0);

  sambungkan();
  assert.deepEqual((await inbox()).conversations, []);
  assert.equal((await balas(percakapan.id)).status, 404);
  assert.equal((await kirim('post', '/admin/whatsapp/simulation', admin, { nama: 'Bima', no_whatsapp: '081211112222', isi: 'Tes' })).status, 409);
  assert.equal(keMeta.length, 0);
});
