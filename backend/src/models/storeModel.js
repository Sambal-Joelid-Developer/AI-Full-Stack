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

const BRANCH_COLUMNS = 'id_store, nama_cabang, alamat, maps_url';

export const listBranches = async () => {
  const result = await pool.query(
    `SELECT s.id_store, s.nama_cabang, s.alamat, s.maps_url,
            (SELECT COUNT(*) FROM users u
             WHERE u.id_store = s.id_store AND u.role = 'pic_cabang' AND u.status = 'active')::int AS jumlah_pic
     FROM public.stores s
     WHERE s.is_listed
     ORDER BY s.display_order NULLS LAST, s.nama_cabang`
  );
  return result.rows;
};

export const findBranch = async (idStore) => {
  const result = await pool.query(
    `SELECT ${BRANCH_COLUMNS} FROM public.stores WHERE id_store = $1 AND is_listed`,
    [idStore]
  );
  return result.rows[0] ?? null;
};

// null kalau ID-nya sudah dipakai cabang lain.
export const createBranch = async ({ id_store, nama_cabang, alamat, maps_url }) => {
  const result = await pool.query(
    `INSERT INTO public.stores (id_store, nama_cabang, alamat, maps_url, display_order)
     VALUES ($1, $2, $3, $4, (SELECT COALESCE(MAX(display_order), 0) + 1 FROM public.stores))
     ON CONFLICT (id_store) DO NOTHING
     RETURNING ${BRANCH_COLUMNS}`,
    [id_store, nama_cabang, alamat, maps_url]
  );
  return result.rows[0] ?? null;
};

// Peta kecil di website menunjuk lokasi lama, jadi dikosongkan kalau link Google Maps-nya diganti.
export const updateBranch = async ({ id_store, nama_cabang, alamat, maps_url }) => {
  const result = await pool.query(
    `UPDATE public.stores
     SET nama_cabang = $2, alamat = $3, maps_url = $4,
         maps_embed_url = CASE WHEN maps_url IS NOT DISTINCT FROM $4 THEN maps_embed_url END
     WHERE id_store = $1 AND is_listed
     RETURNING ${BRANCH_COLUMNS}`,
    [id_store, nama_cabang, alamat, maps_url]
  );
  return result.rows[0];
};
