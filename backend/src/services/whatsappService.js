import { waitUntil } from '@vercel/functions';
import * as whatsappModel from '../models/whatsappModel.js';
import { httpError } from '../utils/httpError.js';
import { isUuid } from '../utils/validate.js';
import { isAiReady } from './aiClient.js';
import { answerCustomer } from './chatbotService.js';
import { readEvent } from './wahaClient.js';
import { explainFailure } from './whatsappClient.js';
import { getMissingEnv, getPanelUrl, getProblem, hasReplyLimit, isConnected, markAsRead } from './whatsappGateway.js';
import { deliver } from './whatsappSender.js';

const REPLY_WINDOW = 24 * 60 * 60 * 1000;
const STATUSES = ['sent', 'delivered', 'read', 'failed'];

// Percakapan simulasi cuma tampil selama nomor belum tersambung, jadi tidak pernah tercampur dengan yang asli.
const isSimulating = () => !isConnected();

const toConversation = ({ lastDirection, lastStatus, lastType, lastText, lastFromAi, lastAt, ...row }) => {
  const limited = hasReplyLimit();
  const replyUntil = limited && row.lastIncomingAt ? new Date(row.lastIncomingAt.getTime() + REPLY_WINDOW) : null;
  return {
    ...row,
    needsReply: !row.done && (row.mode === 'menunggu' || lastDirection === 'masuk' || lastStatus === 'failed'),
    canReply: row.simulated || !limited || Boolean(replyUntil && replyUntil > new Date()),
    replyUntil,
    lastMessage: { direction: lastDirection, status: lastStatus, type: lastType, text: lastText, fromAi: lastFromAi, at: lastAt },
  };
};

const getConversation = async (id) => {
  const row = isUuid(id) ? await whatsappModel.findConversation(id, isSimulating()) : null;
  if (!row) throw httpError(404, 'Percakapan tidak ditemukan.');
  return toConversation(row);
};

export const getInbox = async () => {
  const panelUrl = getPanelUrl();
  if (panelUrl) return { connected: true, missing: [], problem: null, bot: false, panelUrl, conversations: [] };

  const [problem, conversations] = await Promise.all([getProblem(), whatsappModel.listConversations(isSimulating())]);
  return {
    connected: isConnected(),
    missing: getMissingEnv(),
    problem,
    bot: isAiReady(),
    panelUrl,
    conversations: conversations.map(toConversation),
  };
};

export const getMessages = async (id) => {
  const conversation = await getConversation(id);
  return whatsappModel.listMessages(conversation.id);
};

export const reply = async (admin, id, isi) => {
  const conversation = await getConversation(id);
  if (!conversation.canReply) {
    throw httpError(409, 'Sudah lewat 24 jam sejak pesan terakhir pelanggan. WhatsApp baru mengizinkan balasan setelah pelanggan menulis lagi.');
  }

  // Diubah sebelum mengirim, supaya AI yang sedang menyusun jawaban langsung berhenti.
  await whatsappModel.setMode(id, 'admin');
  const idMessage = await deliver(conversation, { isi, idUser: admin.id_user });
  await whatsappModel.clearUnread(id);
  return whatsappModel.findMessage(idMessage);
};

export const readConversation = async (id) => {
  const conversation = await getConversation(id);
  const lastMessageId = await whatsappModel.clearUnread(id);
  if (conversation.simulated || !lastMessageId) return;
  // Centang biru cuma pelengkap, jadi inbox tetap jalan walau WhatsApp menolaknya.
  await markAsRead({ nomor: conversation.phone, messageId: lastMessageId }).catch((err) => console.error('Gagal menandai pesan WhatsApp dibaca:', err.message));
};

export const changeConversation = async (id, value) => {
  const { done, note, mode } = await getConversation(id);
  // Yang sudah selesai dikembalikan ke AI, jadi pelanggan yang menulis lagi tetap ada yang menjawab.
  const nextMode = value.selesai ? 'ai' : mode;
  await whatsappModel.updateConversation(id, { selesai: done, catatan: note, mode: nextMode, ...value });
  return getConversation(id);
};

// AI menjawab di belakang, supaya webhook tidak menunggu. Di Vercel waitUntil menjaga fungsinya tetap hidup.
const receive = async (message) => {
  const saved = await whatsappModel.saveIncoming(message);
  // Panel luar punya AI sendiri. Kalau dua-duanya menjawab, pelanggan dapat dua balasan.
  if (getPanelUrl()) return saved.idConversation;
  waitUntil(answerCustomer(saved).catch((err) => console.error('Chatbot berhenti:', err.message)));
  return saved.idConversation;
};

export const simulateIncoming = async ({ nama, no_whatsapp, isi }) => {
  if (isConnected()) throw httpError(409, 'Nomor WhatsApp sudah tersambung, jadi simulasi dimatikan.');
  return getConversation(await receive({
    nomor: no_whatsapp.replace(/^0/, '62'),
    nama,
    simulasi: true,
    jenis: 'text',
    isi,
    status: 'simulated',
    waMessageId: null,
    createdAt: new Date(),
  }));
};

const getText = (message) => message.text?.body ?? message[message.type]?.caption ?? '';

const saveMessage = async (message, contacts = []) => {
  if (!message.from) {
    console.error('Pesan WhatsApp tanpa nomor pengirim dilewati.');
    return;
  }
  await receive({
    nomor: message.from,
    nama: contacts.find(({ wa_id }) => wa_id === message.from)?.profile?.name?.slice(0, 120) ?? null,
    simulasi: false,
    jenis: String(message.type).slice(0, 20),
    isi: getText(message),
    status: 'received',
    waMessageId: message.id,
    createdAt: new Date(Number(message.timestamp) * 1000),
  });
};

// Kalau ada yang gagal disimpan, webhook dijawab 500 dan Meta mengirim ulang nanti.
export const receiveWebhook = async ({ entry = [] }) => {
  const values = entry.flatMap(({ changes = [] }) => changes)
    .filter(({ field, value }) => (
      field === 'messages' && value?.metadata?.phone_number_id === process.env.WA_PHONE_NUMBER_ID
    ))
    .map(({ value }) => value);

  for (const { messages = [], contacts, statuses = [] } of values) {
    for (const message of messages) await saveMessage(message, contacts);
    for (const { id, status, errors } of statuses) {
      if (!STATUSES.includes(status)) continue;
      await whatsappModel.advanceStatus(id, status, status === 'failed' ? explainFailure(errors?.[0]?.code) : null);
    }
  }
};

// Sama seperti di atas: kalau gagal disimpan, WAHA mengirim ulang.
export const receiveWahaEvent = async (body) => {
  const { message, status } = await readEvent(body);
  if (message) await receive(message);
  if (status) await whatsappModel.advanceStatus(status.id, status.status, status.reason);
};
