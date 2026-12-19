// Satu-satunya tempat yang menghubungi server WAHA (https://waha.devlike.pro/docs).
// WAHA menyambungkan nomor lewat scan QR seperti WhatsApp Web, jadi bukan jalur resmi Meta.
const TIMEOUT = 15_000;
const CHECK_TIMEOUT = 3_000;

export const WAHA_ENV = ['WAHA_BASE_URL', 'WAHA_API_KEY', 'WAHA_WEBHOOK_SECRET', 'WAHA_SESSION_NAME'];
export const getMissingEnv = () => WAHA_ENV.filter((name) => !process.env[name]);

const getSession = () => process.env.WAHA_SESSION_NAME;

const call = (path, { method = 'GET', body, timeout = TIMEOUT } = {}) => (
  fetch(`${process.env.WAHA_BASE_URL.replace(/\/+$/, '')}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', 'X-Api-Key': process.env.WAHA_API_KEY },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(timeout),
  })
);

const explainStatus = (status) => {
  if (status === 401 || status === 403) return 'WAHA menolak kuncinya. Minta developer mengecek WAHA_API_KEY.';
  if (status === 404 || status === 422) return 'Sesi WhatsApp di WAHA belum siap. Cek sesinya, lalu kirim lagi.';
  return `WAHA menolak pesan ini (kode ${status}).`;
};

const post = async (path, body) => {
  const response = await call(path, { method: 'POST', body: { session: getSession(), ...body } }).catch(() => {
    throw new Error('Server WAHA tidak bisa dihubungi. Coba kirim lagi.');
  });
  if (!response.ok) throw new Error(explainStatus(response.status));
  return response.json().catch(() => null);
};

// Nomor yang disamarkan WhatsApp disimpan apa adanya (123@lid), sisanya cuma angka.
const toChatId = (nomor) => (nomor.includes('@') ? nomor : `${nomor}@c.us`);

// ID dari WAHA bentuknya true_628xx@c.us_KODE, dan bagian tengahnya bisa beda antara kiriman dan kabar statusnya.
// Yang disimpan cuma kodenya.
const toMessageKey = (id) => id?.split('_')[2] ?? id ?? null;

export const sendText = async (nomor, text) => {
  const sent = await post('/api/sendText', { chatId: toChatId(nomor), text, linkPreview: false });
  // Bentuk jawabannya beda tiap mesin WAHA.
  const id = sent?.id?._serialized ?? sent?.id ?? sent?.key?.id;
  return typeof id === 'string' ? toMessageKey(id) : null;
};

export const markAsRead = (nomor) => post('/api/sendSeen', { chatId: toChatId(nomor) });

const SESSION_PROBLEMS = {
  SCAN_QR_CODE: 'Nomor WhatsApp belum tersambung. Scan QR-nya dulu di WAHA.',
  STARTING: 'WAHA sedang menyala. Tunggu sebentar.',
};

// null kalau sesinya siap dipakai.
export const getProblem = async () => {
  let response;
  try {
    response = await call(`/api/sessions/${encodeURIComponent(getSession())}`, { timeout: CHECK_TIMEOUT });
  } catch {
    return 'Server WAHA tidak bisa dihubungi. Cek apakah WAHA menyala dan WAHA_BASE_URL benar.';
  }
  if (response.status === 404) return `Sesi "${getSession()}" tidak ada di WAHA.`;
  if (response.status >= 500) return `Server WAHA belum bisa dibuka dari internet (kode ${response.status}). Cek alamat dan SSL-nya.`;
  if (!response.ok) return explainStatus(response.status);
  const status = (await response.json().catch(() => null))?.status;
  return status === 'WORKING' ? null : SESSION_PROBLEMS[status] ?? `Sesi WhatsApp di WAHA tidak aktif (${status}).`;
};

// Cuma chat pribadi. Grup, status, dan saluran diabaikan.
const PRIVATE_CHAT = /^(\d+)@(c\.us|s\.whatsapp\.net|lid)$/;

// WhatsApp kadang menyamarkan nomor pelanggan. WAHA biasanya tahu nomor aslinya.
const findNumber = async (from) => {
  const [, digits, server] = from.match(PRIVATE_CHAT);
  if (server !== 'lid') return digits;
  const response = await call(`/api/${encodeURIComponent(getSession())}/lids/${encodeURIComponent(from)}`).catch(() => null);
  const { pn } = (response?.ok && await response.json().catch(() => null)) || {};
  return pn?.match(PRIVATE_CHAT)?.[1] ?? from;
};

const getType = ({ hasMedia, media, location, vCards }) => {
  if (location) return 'location';
  if (vCards?.length) return 'contacts';
  if (!hasMedia) return 'text';
  const [type] = (media?.mimetype ?? '').split('/');
  return ['image', 'audio', 'video'].includes(type) ? type : 'document';
};

const getName = ({ notifyName, pushName, Info } = {}) => notifyName || pushName || Info?.PushName || null;

const ACK_STATUSES = { ERROR: 'failed', SERVER: 'sent', DEVICE: 'delivered', READ: 'read', PLAYED: 'read' };

// Mengubah kiriman WAHA jadi { message } atau { status }. Objek kosong berarti tidak perlu dicatat.
export const readEvent = async ({ event, session, payload }) => {
  if (session !== getSession() || !payload) return {};

  if (event === 'message.ack') {
    const status = payload.fromMe && ACK_STATUSES[payload.ackName];
    return status ? {
      status: { id: toMessageKey(payload.id), status, reason: status === 'failed' ? 'WhatsApp gagal mengirim pesan ini.' : null },
    } : {};
  }

  if (event !== 'message' || payload.fromMe || !PRIVATE_CHAT.test(payload.from)) return {};
  const jenis = getType(payload);
  if (jenis === 'text' && !payload.body) return {};
  return {
    message: {
      nomor: await findNumber(payload.from),
      nama: getName(payload._data)?.slice(0, 120) ?? null,
      simulasi: false,
      jenis,
      isi: payload.body ?? '',
      status: 'received',
      waMessageId: toMessageKey(payload.id),
      createdAt: new Date(payload.timestamp * 1000),
    },
  };
};
