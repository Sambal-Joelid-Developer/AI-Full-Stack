import * as whatsappModel from '../models/whatsappModel.js';
import { sendText } from './whatsappGateway.js';

// Mencatat balasan lalu mengirimnya. Yang gagal tetap tercatat dengan alasannya.
export const deliver = async ({ id, phone, simulated }, { isi, idUser = null, fromAi = false }) => {
  const idMessage = await whatsappModel.createReply({
    idConversation: id, idUser, isi, fromAi, status: simulated ? 'simulated' : 'sending',
  });
  if (simulated) return idMessage;
  try {
    await whatsappModel.updateReply(idMessage, { status: 'sent', waMessageId: await sendText(phone, isi) });
  } catch (err) {
    await whatsappModel.updateReply(idMessage, { status: 'failed', alasanGagal: err.message });
  }
  return idMessage;
};
