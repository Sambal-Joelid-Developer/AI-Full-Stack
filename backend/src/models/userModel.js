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
