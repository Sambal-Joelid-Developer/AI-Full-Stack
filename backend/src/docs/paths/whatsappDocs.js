import {
  adminForbidden, fail, jsonBody, security, serverError, success, unauthorized,
} from '../responses.js';

const notFound = fail('Percakapan tidak ada.', 'Percakapan tidak ditemukan.');
const invalid = fail('Isian tidak lolos validasi Joi.', 'Isi pesan wajib diisi.');
const id = { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } };
const isi = { type: 'string', maxLength: 4096, example: 'Buka jam 10 pagi, Kak.' };

const message = {
  type: 'object',
  properties: {
    id: { type: 'string', example: '12' },
    direction: { type: 'string', enum: ['masuk', 'keluar'] },
    type: { type: 'string', example: 'text' },
    text: { type: 'string', example: 'Cervino buka jam berapa?' },
    status: { type: 'string', enum: ['received', 'simulated', 'sending', 'sent', 'delivered', 'read', 'failed'] },
    failReason: { type: 'string', nullable: true },
    fromAi: { type: 'boolean', description: 'true kalau ditulis chatbot.' },
    adminName: { type: 'string', nullable: true },
    createdAt: { type: 'string', format: 'date-time' },
  },
};
const conversation = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    phone: { type: 'string', example: '6281234567890' },
    name: { type: 'string', nullable: true, example: 'Bima' },
    simulated: { type: 'boolean' },
    unread: { type: 'integer', example: 2 },
    done: { type: 'boolean' },
    note: { type: 'string', nullable: true, description: 'Catatan internal, tidak dikirim ke pelanggan.' },
    mode: { type: 'string', enum: ['ai', 'menunggu', 'admin'], description: 'Siapa yang menjawab: AI, menunggu admin, atau admin.' },
    needsReply: { type: 'boolean' },
    canReply: { type: 'boolean', description: 'false kalau sudah lewat 24 jam dari pesan terakhir pelanggan. Di WAHA selalu true.' },
    replyUntil: { type: 'string', format: 'date-time', nullable: true },
    lastMessage: { type: 'object' },
  },
};

const operation = (operationId, summary, { responses, ...rest }) => ({
  tags: ['WhatsApp'],
  summary,
  operationId,
  security,
  ...rest,
  responses: { ...responses, 401: unauthorized, 403: adminForbidden, 500: serverError },
});
const body = (properties) => ({ required: true, ...jsonBody({ type: 'object', properties }) });

const whatsappDocs = {
  '/whatsapp/webhook': {
    get: {
      tags: ['WhatsApp'],
      summary: 'Verifikasi webhook dari Meta',
      operationId: 'verifyWhatsappWebhook',
      parameters: ['hub.mode', 'hub.verify_token', 'hub.challenge'].map((name) => ({ name, in: 'query', schema: { type: 'string' } })),
      responses: { 200: { description: 'Nilai hub.challenge.' }, 403: fail('Token tidak cocok.', 'Token verifikasi webhook tidak cocok.') },
    },
    post: {
      tags: ['WhatsApp'],
      summary: 'Pesan dan status baru dari Meta',
      operationId: 'receiveWhatsappWebhook',
      description: 'Diperiksa lewat header X-Hub-Signature-256. Pesan yang dikirim ulang tidak tercatat dua kali.',
      responses: {
        200: { description: 'Diterima.' },
        401: fail('Tanda tangan tidak cocok.', 'Tanda tangan webhook tidak cocok.'),
        500: serverError,
      },
    },
  },
  '/whatsapp/waha': {
    post: {
      tags: ['WhatsApp'],
      summary: 'Pesan dan status baru dari WAHA',
      operationId: 'receiveWahaWebhook',
      description: 'Diperiksa lewat header X-Webhook-Hmac (sha512). Yang dicatat cuma event message dan message.ack dari chat pribadi.',
      responses: {
        200: { description: 'Diterima.' },
        401: fail('Tanda tangan tidak cocok.', 'Tanda tangan webhook tidak cocok.'),
        500: serverError,
      },
    },
  },
  '/admin/whatsapp': {
    get: operation('showInbox', 'Daftar percakapan', {
      responses: {
        200: success('Isi inbox.', {
          type: 'object',
          properties: {
            connected: { type: 'boolean', description: 'true kalau semua env WAHA_* atau WA_* sudah diisi.' },
            problem: { type: 'string', nullable: true, description: 'Penyebab WAHA belum siap. null kalau tidak ada masalah.' },
            missing: { type: 'array', items: { type: 'string' }, example: ['WA_ACCESS_TOKEN'] },
            bot: { type: 'boolean', description: 'true kalau AI_API_KEY sudah diisi.' },
            panelUrl: {
              type: 'string',
              nullable: true,
              description: 'Isi WHATSAPP_PANEL_URL. Kalau ada, halaman admin memakai panel itu dan daftar percakapan dikosongkan.',
            },
            conversations: { type: 'array', items: conversation },
          },
        }),
      },
    }),
  },
  '/admin/whatsapp/{id}': {
    patch: operation('editConversation', 'Tandai selesai, ubah catatan internal, atau ganti mode', {
      description: 'Percakapan yang ditandai selesai otomatis kembali ke mode ai.',
      parameters: [id],
      requestBody: body({
        selesai: { type: 'boolean' }, catatan: { type: 'string', maxLength: 1000 }, mode: { type: 'string', enum: ['ai', 'menunggu', 'admin'] },
      }),
      responses: { 200: success('Tersimpan.', conversation), 400: invalid, 404: notFound },
    }),
  },
  '/admin/whatsapp/{id}/messages': {
    get: operation('showMessages', '200 pesan terakhir', {
      parameters: [id],
      responses: { 200: success('Isi percakapan.', { type: 'array', items: message }), 404: notFound },
    }),
    post: operation('sendReply', 'Balas pelanggan', {
      description: 'Pesan yang ditolak WhatsApp tetap dijawab 201 dengan status failed dan alasannya di failReason.',
      parameters: [id],
      requestBody: body({ isi }),
      responses: {
        201: success('Pesan tercatat.', message),
        400: invalid,
        404: notFound,
        409: fail('Sudah lewat 24 jam.', 'Sudah lewat 24 jam sejak pesan terakhir pelanggan.'),
      },
    }),
  },
  '/admin/whatsapp/{id}/read': {
    post: operation('markConversationRead', 'Tandai sudah dibaca', {
      parameters: [id],
      responses: { 200: { description: 'Ditandai.' }, 404: notFound },
    }),
  },
  '/admin/whatsapp/simulation': {
    post: operation('simulateIncoming', 'Coba pesan masuk tanpa nomor WhatsApp', {
      description: 'Cuma jalan selama nomor WhatsApp belum tersambung. Tidak ada yang dikirim ke WhatsApp.',
      requestBody: body({
        nama: { type: 'string', example: 'Bima' }, no_whatsapp: { type: 'string', example: '081234567890' }, isi,
      }),
      responses: {
        201: success('Percakapan simulasi.', conversation),
        400: invalid,
        409: fail('Nomor sudah tersambung.', 'Nomor WhatsApp sudah tersambung, jadi simulasi dimatikan.'),
      },
    }),
  },
};

export default whatsappDocs;
