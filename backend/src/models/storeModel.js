import pool from '../config/db.js';

export const getListedStores = async () => {
  const result = await pool.query(
    `SELECT id_store, nama_cabang, alamat, maps_url, maps_embed_url, gofood_url, id_image
     FROM public.stores
     WHERE is_listed
     ORDER BY display_order NULLS LAST, nama_cabang, id_store`
  );
  return result.rows;
};

const BRANCH_COLUMNS = 'id_store, nama_cabang, alamat, maps_url, gofood_url, id_image';

export const listBranches = async () => {
  const result = await pool.query(
    `SELECT s.id_store, s.nama_cabang, s.alamat, s.maps_url, s.gofood_url, s.id_image,
            (SELECT COUNT(*) FROM users u
             WHERE u.id_store = s.id_store AND u.role = 'pic_cabang')::int AS jumlah_pic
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

// null kalau ID-nya sudah dipakai cabang lain yang masih tampil.
// Cabang yang dulu disembunyikan (punya laporan lama) dibuka lagi dengan info baru, laporannya ikut kembali.
export const createBranch = async ({ id_store, nama_cabang, alamat, maps_url, gofood_url, id_image }) => {
  const result = await pool.query(
    `INSERT INTO public.stores AS s (id_store, nama_cabang, alamat, maps_url, gofood_url, id_image, display_order)
     VALUES ($1, $2, $3, $4, $5, $6, (SELECT COALESCE(MAX(display_order), 0) + 1 FROM public.stores))
     ON CONFLICT (id_store) DO UPDATE
     SET nama_cabang = EXCLUDED.nama_cabang, alamat = EXCLUDED.alamat, maps_url = EXCLUDED.maps_url,
         gofood_url = EXCLUDED.gofood_url, id_image = EXCLUDED.id_image, display_order = EXCLUDED.display_order,
         is_listed = true,
         maps_embed_url = CASE WHEN s.maps_url IS NOT DISTINCT FROM EXCLUDED.maps_url THEN s.maps_embed_url END
     WHERE NOT s.is_listed
     RETURNING ${BRANCH_COLUMNS}`,
    [id_store, nama_cabang, alamat, maps_url, gofood_url, id_image]
  );
  return result.rows[0] ?? null;
};

// Peta kecil di website menunjuk lokasi lama, jadi dikosongkan kalau link Google Maps-nya diganti.
export const updateBranch = async ({ id_store, nama_cabang, alamat, maps_url, gofood_url, id_image }) => {
  const result = await pool.query(
    `UPDATE public.stores
     SET nama_cabang = $2, alamat = $3, maps_url = $4, gofood_url = $5, id_image = $6,
         maps_embed_url = CASE WHEN maps_url IS NOT DISTINCT FROM $4 THEN maps_embed_url END
     WHERE id_store = $1 AND is_listed
     RETURNING ${BRANCH_COLUMNS}`,
    [id_store, nama_cabang, alamat, maps_url, gofood_url, id_image]
  );
  return result.rows[0];
};

export const branchHasReports = async (idStore) => {
  const result = await pool.query('SELECT 1 FROM public.daily_reports WHERE id_store = $1 LIMIT 1', [idStore]);
  return result.rowCount > 0;
};

// Disembunyikan dari website & admin, tapi barisnya tetap ada supaya laporan lama masih menunjuk ke cabang ini.
export const hideBranch = async (idStore) => {
  await pool.query('UPDATE public.stores SET is_listed = false WHERE id_store = $1', [idStore]);
};

// Menu cabang ini (store_menu) ikut terhapus lewat ON DELETE CASCADE.
export const deleteBranch = async (idStore) => {
  await pool.query('DELETE FROM public.stores WHERE id_store = $1', [idStore]);
};
