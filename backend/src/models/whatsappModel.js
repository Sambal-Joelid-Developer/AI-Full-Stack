import pool from '../config/db.js';

const CONVERSATIONS = `
  SELECT c.id_conversation AS id,
         c.nomor AS phone,
         c.nama AS name,
         c.simulasi AS simulated,
         c.belum_dibaca AS unread,
         c.selesai AS done,
         c.catatan AS note,
         c.mode,
         c.pesan_masuk_terakhir AS "lastIncomingAt",
         m.arah AS "lastDirection",
         m.status AS "lastStatus",
         m.jenis AS "lastType",
         m.isi AS "lastText",
         m.dari_ai AS "lastFromAi",
         m.created_at AS "lastAt"
  FROM wa_conversations c
  JOIN LATERAL (
    SELECT arah, status, jenis, isi, dari_ai, created_at
    FROM wa_messages
    WHERE id_conversation = c.id_conversation
    ORDER BY id_message DESC
    LIMIT 1
  ) m ON true`;

const MESSAGES = `
  SELECT m.id_message::text AS id,
         m.arah AS direction,
         m.jenis AS type,
         m.isi AS text,
         m.status,
         m.alasan_gagal AS "failReason",
         m.dari_ai AS "fromAi",
         u.nama_lengkap AS "adminName",
         m.created_at AS "createdAt"
  FROM wa_messages m
  LEFT JOIN users u ON u.id_user = m.id_user`;

const first = ({ rows }) => rows[0] ?? null;

export const listConversations = async (simulasi) => {
  const result = await pool.query(
    `${CONVERSATIONS} WHERE c.simulasi = $1 ORDER BY m.created_at DESC LIMIT 200`,
    [simulasi]
  );
  return result.rows;
};

export const findConversation = async (id, simulasi) => first(await pool.query(
  `${CONVERSATIONS} WHERE c.id_conversation = $1 AND c.simulasi = $2`,
  [id, simulasi]
));

// 200 pesan terakhir, urut dari yang paling lama.
export const listMessages = async (idConversation) => {
  const result = await pool.query(
    `${MESSAGES} WHERE m.id_conversation = $1 ORDER BY m.id_message DESC LIMIT 200`,
    [idConversation]
  );
  return result.rows.reverse();
};

// Pesan dengan ID WhatsApp yang sama cuma dihitung sekali, jadi aman kalau webhook-nya dikirim ulang.
// idMessage null berarti pesannya sudah pernah tercatat.
export const saveIncoming = async ({ nomor, nama, simulasi, jenis, isi, status, waMessageId, createdAt }) => {
  const { id_conversation } = first(await pool.query(
    `INSERT INTO wa_conversations (nomor, nama, simulasi) VALUES ($1, $2, $3)
     ON CONFLICT (nomor, simulasi) DO UPDATE SET nama = COALESCE(EXCLUDED.nama, wa_conversations.nama)
     RETURNING id_conversation`,
    [nomor, nama, simulasi]
  ));
  const saved = first(await pool.query(
    `WITH baru AS (
       INSERT INTO wa_messages (id_conversation, arah, jenis, isi, status, wa_message_id, created_at)
       VALUES ($1, 'masuk', $2, $3, $4, $5, $6)
       ON CONFLICT (wa_message_id) DO NOTHING
       RETURNING id_message, id_conversation, created_at
     )
     UPDATE wa_conversations c
     SET belum_dibaca = c.belum_dibaca + 1,
         selesai = false,
         pesan_masuk_terakhir = GREATEST(c.pesan_masuk_terakhir, baru.created_at)
     FROM baru
     WHERE c.id_conversation = baru.id_conversation
     RETURNING baru.id_message::text AS id`,
    [id_conversation, jenis, isi, status, waMessageId, createdAt]
  ));
  return { idConversation: id_conversation, idMessage: saved?.id ?? null };
};

export const createReply = async ({ idConversation, idUser, isi, status, fromAi }) => {
  const { id_message } = first(await pool.query(
    `INSERT INTO wa_messages (id_conversation, arah, isi, status, id_user, dari_ai)
     VALUES ($1, 'keluar', $2, $3, $4, $5)
     RETURNING id_message`,
    [idConversation, isi, status, idUser, fromAi]
  ));
  return id_message;
};

export const updateReply = async (idMessage, { status, waMessageId = null, alasanGagal = null }) => {
  await pool.query(
    'UPDATE wa_messages SET status = $2, wa_message_id = $3, alasan_gagal = $4 WHERE id_message = $1',
    [idMessage, status, waMessageId, alasanGagal]
  );
};

export const findMessage = async (idMessage) => first(await pool.query(
  `${MESSAGES} WHERE m.id_message = $1`,
  [idMessage]
));

// Kabar dari WhatsApp bisa datang tidak berurutan, jadi status cuma boleh maju.
export const advanceStatus = async (waMessageId, status, alasanGagal) => {
  await pool.query(
    `UPDATE wa_messages
     SET status = $2, alasan_gagal = $3
     WHERE wa_message_id = $1
       AND arah = 'keluar'
       AND ($2 = 'failed' OR array_position(ARRAY['sending', 'sent', 'delivered', 'read'], status::text)
                           < array_position(ARRAY['sending', 'sent', 'delivered', 'read'], $2::text))`,
    [waMessageId, status, alasanGagal]
  );
};

// Mengembalikan ID pesan terakhir dari pelanggan, untuk dikabarkan sudah dibaca ke WhatsApp.
export const clearUnread = async (idConversation) => {
  await pool.query('UPDATE wa_conversations SET belum_dibaca = 0 WHERE id_conversation = $1', [idConversation]);
  const last = first(await pool.query(
    `SELECT wa_message_id FROM wa_messages
     WHERE id_conversation = $1 AND arah = 'masuk' AND wa_message_id IS NOT NULL
     ORDER BY id_message DESC
     LIMIT 1`,
    [idConversation]
  ));
  return last?.wa_message_id ?? null;
};

export const updateConversation = async (id, { selesai, catatan, mode }) => {
  await pool.query(
    'UPDATE wa_conversations SET selesai = $2, catatan = $3, mode = $4 WHERE id_conversation = $1',
    [id, selesai, catatan, mode]
  );
};

export const setMode = async (id, mode) => {
  await pool.query('UPDATE wa_conversations SET mode = $2 WHERE id_conversation = $1', [id, mode]);
};

// false kalau sudah tidak dipegang AI, misalnya admin keburu membalas.
export const handOver = async (id) => {
  const { rowCount } = await pool.query(
    "UPDATE wa_conversations SET mode = 'menunggu' WHERE id_conversation = $1 AND mode = 'ai'",
    [id]
  );
  return rowCount > 0;
};

// Yang perlu diketahui chatbot sebelum menjawab.
export const getBotState = async (id) => first(await pool.query(
  `SELECT c.id_conversation AS id, c.nomor AS phone, c.nama AS name, c.simulasi AS simulated, c.mode,
          (SELECT MAX(id_message)::text FROM wa_messages
           WHERE id_conversation = c.id_conversation AND arah = 'masuk') AS "lastIncomingId",
          (SELECT COUNT(*)::int FROM wa_messages
           WHERE id_conversation = c.id_conversation AND dari_ai
             AND created_at > NOW() - INTERVAL '10 minutes') AS "recentReplies"
   FROM wa_conversations c
   WHERE c.id_conversation = $1`,
  [id]
));

// Pesan terakhir untuk konteks chatbot, urut dari yang paling lama. Yang gagal terkirim tidak ikut.
export const listRecentTexts = async (id, limit) => {
  const { rows } = await pool.query(
    `SELECT arah AS direction, jenis AS type, isi AS text
     FROM wa_messages
     WHERE id_conversation = $1 AND status <> 'failed'
     ORDER BY id_message DESC
     LIMIT $2`,
    [id, limit]
  );
  return rows.reverse();
};
