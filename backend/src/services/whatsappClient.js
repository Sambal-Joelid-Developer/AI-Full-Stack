// Satu-satunya tempat yang menghubungi WhatsApp Cloud API milik Meta.
// https://developers.facebook.com/documentation/business-messaging/whatsapp/messages/send-messages
const GRAPH_URL = 'https://graph.facebook.com/v27.0';
const TIMEOUT = 15_000;

export const WA_ENV = ['WA_PHONE_NUMBER_ID', 'WA_ACCESS_TOKEN', 'WA_APP_SECRET', 'WA_VERIFY_TOKEN'];

export const getMissingEnv = () => WA_ENV.filter((name) => !process.env[name]);
export const isConnected = () => getMissingEnv().length === 0;

const FAIL_REASONS = {
  131026: 'Nomor ini tidak bisa menerima pesan WhatsApp.',
  131047: 'Sudah lewat 24 jam sejak pesan terakhir pelanggan, jadi WhatsApp menolak balasan ini.',
  131056: 'Terlalu banyak pesan ke nomor ini dalam waktu singkat. Tunggu sebentar, lalu kirim lagi.',
  190: 'Token WhatsApp sudah tidak berlaku. Minta developer menggantinya.',
};

export const explainFailure = (code) => (
  FAIL_REASONS[code] ?? `WhatsApp menolak pesan ini${code ? ` (kode ${code})` : ''}.`
);

const post = async (body) => {
  const response = await fetch(`${GRAPH_URL}/${process.env.WA_PHONE_NUMBER_ID}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.WA_ACCESS_TOKEN}` },
    body: JSON.stringify({ messaging_product: 'whatsapp', ...body }),
    signal: AbortSignal.timeout(TIMEOUT),
  }).catch(() => {
    throw new Error('Server WhatsApp tidak bisa dihubungi. Coba kirim lagi.');
  });

  const result = await response.json().catch(() => null);
  if (!response.ok) throw new Error(explainFailure(result?.error?.code));
  return result;
};

// Mengembalikan ID pesan dari Meta. Kabar terkirim atau dibaca menyusul lewat webhook.
export const sendText = async (nomor, text) => {
  const result = await post({
    recipient_type: 'individual', to: `+${nomor}`, type: 'text', text: { preview_url: false, body: text },
  });
  return result?.messages?.[0]?.id ?? null;
};

export const markAsRead = (messageId) => post({ status: 'read', message_id: messageId });
