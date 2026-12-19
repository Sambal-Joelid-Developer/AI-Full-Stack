import { createHmac, timingSafeEqual } from 'node:crypto';
import * as whatsappService from '../services/whatsappService.js';
import { conversationSchema, replySchema, simulationSchema } from '../utils/adminValidators.js';
import { httpError } from '../utils/httpError.js';
import { validate } from '../utils/validate.js';

const isSame = (first, second) => {
  const [a, b] = [Buffer.from(first), Buffer.from(second)];
  return a.length === b.length && timingSafeEqual(a, b);
};

// Dipanggil express.json sebelum isinya dibaca. Yang lolos cuma kiriman yang benar-benar dari Meta.
export const checkSignature = (req, _res, rawBody) => {
  const secret = process.env.WA_APP_SECRET;
  const expected = secret && `sha256=${createHmac('sha256', secret).update(rawBody).digest('hex')}`;
  req.isFromMeta = Boolean(expected && isSame(req.get('X-Hub-Signature-256') ?? '', expected));
};

export const checkWahaSignature = (req, _res, rawBody) => {
  const secret = process.env.WAHA_WEBHOOK_SECRET;
  const expected = secret && createHmac('sha512', secret).update(rawBody).digest('hex');
  req.isFromWaha = Boolean(expected && isSame(req.get('X-Webhook-Hmac') ?? '', expected));
};

export const verifyWebhook = (req, res) => {
  const token = process.env.WA_VERIFY_TOKEN;
  const { 'hub.mode': mode, 'hub.verify_token': sent, 'hub.challenge': challenge } = req.query;
  if (!token || mode !== 'subscribe' || !isSame(String(sent ?? ''), token)) {
    throw httpError(403, 'Token verifikasi webhook tidak cocok.');
  }
  res.type('text/plain').send(String(challenge ?? ''));
};

export const receiveWebhook = async (req, res) => {
  if (!req.isFromMeta) throw httpError(401, 'Tanda tangan webhook tidak cocok.');
  await whatsappService.receiveWebhook(req.body);
  res.sendStatus(200);
};

export const receiveWahaWebhook = async (req, res) => {
  if (!req.isFromWaha) throw httpError(401, 'Tanda tangan webhook tidak cocok.');
  await whatsappService.receiveWahaEvent(req.body);
  res.sendStatus(200);
};

export const showInbox = async (_req, res) => {
  res.json({ status: 'success', data: await whatsappService.getInbox() });
};

export const showMessages = async (req, res) => {
  res.json({ status: 'success', data: await whatsappService.getMessages(req.params.id) });
};

// Pesan yang ditolak WhatsApp tetap tercatat, statusnya failed dan alasannya ada di failReason.
export const sendReply = async (req, res) => {
  const { isi } = validate(replySchema, req.body);
  res.status(201).json({ status: 'success', data: await whatsappService.reply(req.user, req.params.id, isi) });
};

export const markRead = async (req, res) => {
  await whatsappService.readConversation(req.params.id);
  res.json({ status: 'success' });
};

export const editConversation = async (req, res) => {
  const value = validate(conversationSchema, req.body);
  res.json({ status: 'success', data: await whatsappService.changeConversation(req.params.id, value) });
};

export const simulateIncoming = async (req, res) => {
  const value = validate(simulationSchema, req.body);
  res.status(201).json({ status: 'success', data: await whatsappService.simulateIncoming(value) });
};
