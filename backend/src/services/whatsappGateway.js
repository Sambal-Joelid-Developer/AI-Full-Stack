import * as waha from './wahaClient.js';
import * as meta from './whatsappClient.js';

// Nomor WhatsApp bisa tersambung lewat WAHA atau Meta. WAHA dipakai kalau WAHA_BASE_URL diisi.
const usesWaha = () => Boolean(process.env.WAHA_BASE_URL);

export const getMissingEnv = () => (usesWaha() ? waha : meta).getMissingEnv();
export const isConnected = () => getMissingEnv().length === 0;

// Batas balas 24 jam itu aturan Meta. Di WAHA tidak ada.
export const hasReplyLimit = () => !usesWaha();

export const getProblem = async () => (usesWaha() && isConnected() ? waha.getProblem() : null);
export const sendText = (nomor, text) => (usesWaha() ? waha : meta).sendText(nomor, text);
export const markAsRead = ({ nomor, messageId }) => (usesWaha() ? waha.markAsRead(nomor) : meta.markAsRead(messageId));
