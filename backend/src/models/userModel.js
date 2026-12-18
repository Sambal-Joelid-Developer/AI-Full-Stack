import pool from '../config/db.js';

export const findUserByEmail = async (email) => {
  const result = await pool.query(
    `SELECT u.*, s.nama_cabang
     FROM users u
     LEFT JOIN stores s ON u.id_store = s.id_store
     WHERE u.email = $1`,
    [email.toLowerCase()]
  );
  return result.rows[0] || null;
};

export const findUserById = async (idUser) => {
  const result = await pool.query(
    `SELECT u.id_user, u.nama_lengkap, u.email, u.no_whatsapp, u.role, u.status, u.id_store, s.nama_cabang
     FROM users u
     LEFT JOIN stores s ON u.id_store = s.id_store
     WHERE u.id_user = $1`,
    [idUser]
  );
  return result.rows[0] || null;
};

export const createUser = async ({ nama_lengkap, email, no_whatsapp, password_hash, role, id_store }) => {
  const result = await pool.query(
    `INSERT INTO users (nama_lengkap, email, no_whatsapp, password_hash, role, id_store)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id_user, nama_lengkap, email, role, id_store, status, created_at`,
    [nama_lengkap, email.toLowerCase(), no_whatsapp, password_hash, role, id_store]
  );
  return result.rows[0];
};

export const updateUserPassword = async (idUser, password_hash) => {
  await pool.query('UPDATE users SET password_hash = $2 WHERE id_user = $1', [idUser, password_hash]);
};

// PIC aktif per cabang, dipakai dashboard untuk tombol Ingatkan PIC.
export const listActivePics = async () => {
  const result = await pool.query(
    `SELECT id_store AS "branchId", nama_lengkap AS name, no_whatsapp AS phone
     FROM users
     WHERE role = 'pic_cabang' AND status = 'active' AND id_store IS NOT NULL
     ORDER BY nama_lengkap`
  );
  return result.rows;
};

const PIC_COLUMNS = `u.id_user, u.nama_lengkap, u.email, u.no_whatsapp, u.id_store, s.nama_cabang, u.status`;

export const listPics = async () => {
  const result = await pool.query(
    `SELECT ${PIC_COLUMNS}
     FROM users u
     LEFT JOIN stores s ON s.id_store = u.id_store
     WHERE u.role = 'pic_cabang'
     ORDER BY u.status, u.nama_lengkap`
  );
  return result.rows;
};

export const findPic = async (idUser) => {
  const result = await pool.query(
    `SELECT ${PIC_COLUMNS}
     FROM users u
     LEFT JOIN stores s ON s.id_store = u.id_store
     WHERE u.id_user = $1 AND u.role = 'pic_cabang'`,
    [idUser]
  );
  return result.rows[0] ?? null;
};

export const updatePic = async ({ id_user, nama_lengkap, no_whatsapp, id_store, status }) => {
  await pool.query(
    `UPDATE users SET nama_lengkap = $2, no_whatsapp = $3, id_store = $4, status = $5
     WHERE id_user = $1 AND role = 'pic_cabang'`,
    [id_user, nama_lengkap, no_whatsapp, id_store, status]
  );
};

// PIC lain yang sudah memegang cabang ini (selain akun yang sedang diedit).
export const findPicByStore = async (idStore, exceptUserId = null) => {
  const result = await pool.query(
    `SELECT id_user FROM users
     WHERE role = 'pic_cabang' AND id_store = $1 AND id_user IS DISTINCT FROM $2`,
    [idStore, exceptUserId]
  );
  return result.rows[0] ?? null;
};

// Laporan & chat yang pernah diisi PIC ini tetap ada; kolom id_user-nya jadi kosong (ON DELETE SET NULL).
export const deletePic = async (idUser) => {
  await pool.query("DELETE FROM users WHERE id_user = $1 AND role = 'pic_cabang'", [idUser]);
};
