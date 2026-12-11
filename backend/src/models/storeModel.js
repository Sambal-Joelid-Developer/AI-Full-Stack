import pool from '../config/db.js';

export const getListedStores = async () => {
  const result = await pool.query(
    `SELECT id_store, nama_cabang, alamat, maps_url, maps_embed_url
     FROM public.stores
     WHERE is_listed
     ORDER BY display_order NULLS LAST, nama_cabang, id_store`
  );
  return result.rows;
};
