import pool from '../config/db.js';

export const getAllStores = async () => {
  const result = await pool.query(
    'SELECT id_store, nama_cabang FROM stores ORDER BY nama_cabang ASC'
  );
  return result.rows;
};