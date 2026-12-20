import pool from '../config/db.js';

// Kolom item menu cabang, sama untuk halaman publik dan admin.
const ITEM = `m.id_menu_item::text AS id, m.name, m.category, sm.price_idr AS price,
  sm.is_available AS available, m.id_image`;

export const getStoreMenu = async (idStore) => {
  const { rows } = await pool.query(
    `SELECT ${ITEM}
     FROM public.store_menu sm
     JOIN public.menu_items m ON m.id_menu_item = sm.id_menu_item
     WHERE sm.id_store = $1
     ORDER BY m.display_order, m.id_menu_item`,
    [idStore]
  );
  return rows;
};

// Menu semua cabang yang tampil di website, untuk bahan jawaban chatbot.
export const listMenuOfListedStores = async () => {
  const { rows } = await pool.query(
    `SELECT ${ITEM}, s.nama_cabang AS branch
     FROM public.store_menu sm
     JOIN public.menu_items m ON m.id_menu_item = sm.id_menu_item
     JOIN public.stores s ON s.id_store = sm.id_store
     WHERE s.is_listed
     ORDER BY m.display_order, m.id_menu_item, s.display_order NULLS LAST, s.nama_cabang`
  );
  return rows;
};

// Menu katalog yang belum dijual cabang ini (bisa dipasang lagi dari halaman admin).
export const getMenuNotInStore = async (idStore) => {
  const { rows } = await pool.query(
    `SELECT m.id_menu_item::text AS id, m.name, m.category, m.id_image
     FROM public.menu_items m
     WHERE NOT EXISTS (SELECT 1 FROM public.store_menu sm WHERE sm.id_menu_item = m.id_menu_item AND sm.id_store = $1)
     ORDER BY m.display_order, m.id_menu_item`,
    [idStore]
  );
  return rows;
};

export const findMenuItem = async (idMenu) => {
  const { rows } = await pool.query(
    'SELECT id_menu_item::text AS id, name, category, id_image FROM public.menu_items WHERE id_menu_item = $1',
    [idMenu]
  );
  return rows[0] ?? null;
};

// Nama dibandingkan tanpa peduli huruf besar, supaya "lele" dan "Lele" tidak jadi dua menu.
export const findMenuByName = async (name, exceptId = null) => {
  const { rows } = await pool.query(
    'SELECT 1 FROM public.menu_items WHERE lower(name) = lower($1) AND id_menu_item IS DISTINCT FROM $2::bigint',
    [name, exceptId]
  );
  return rows.length > 0;
};

// Menu baru + harga di tiap cabang dalam satu transaksi.
// price_idr katalog diisi harga cabang pertama hanya karena kolom lamanya wajib diisi.
export const createMenuItem = async ({ name, category, id_image, stores }) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows: [item] } = await client.query(
      `INSERT INTO public.menu_items (name, category, price_idr, display_order, id_image)
       VALUES ($1, $2, $3, (SELECT COALESCE(MAX(display_order), 0) + 1 FROM public.menu_items), $4)
       RETURNING id_menu_item::text AS id, name, category, id_image`,
      [name, category, stores[0].price, id_image]
    );
    for (const { id_store, price } of stores) {
      await client.query(
        'INSERT INTO public.store_menu (id_store, id_menu_item, price_idr) VALUES ($1, $2, $3)',
        [id_store, item.id, price]
      );
    }
    await client.query('COMMIT');
    return item;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

export const updateMenuItem = async ({ id, name, category, id_image }) => {
  const { rows } = await pool.query(
    `UPDATE public.menu_items SET name = $2, category = $3, id_image = $4
     WHERE id_menu_item = $1
     RETURNING id_menu_item::text AS id, name, category, id_image`,
    [id, name, category, id_image]
  );
  return rows[0];
};

export const deleteMenuItem = async (idMenu) => {
  await pool.query('DELETE FROM public.menu_items WHERE id_menu_item = $1', [idMenu]);
};

export const upsertStorePrice = async ({ id_store, id_menu_item, price, available }) => {
  await pool.query(
    `INSERT INTO public.store_menu (id_store, id_menu_item, price_idr, is_available) VALUES ($1, $2, $3, $4)
     ON CONFLICT (id_store, id_menu_item) DO UPDATE SET price_idr = EXCLUDED.price_idr, is_available = EXCLUDED.is_available`,
    [id_store, id_menu_item, price, available]
  );
};

export const removeFromStore = async (idStore, idMenu) => {
  await pool.query('DELETE FROM public.store_menu WHERE id_store = $1 AND id_menu_item = $2', [idStore, idMenu]);
};

// Salin menu yang belum ada di cabang tujuan; harga yang sudah diatur di tujuan tidak ditimpa.
export const copyStoreMenu = async (from, to) => {
  const { rowCount } = await pool.query(
    `INSERT INTO public.store_menu (id_store, id_menu_item, price_idr, is_available)
     SELECT $2, id_menu_item, price_idr, is_available FROM public.store_menu WHERE id_store = $1
     ON CONFLICT (id_store, id_menu_item) DO NOTHING`,
    [from, to]
  );
  return rowCount;
};

export const getFirstListedStoreId = async () => {
  const { rows } = await pool.query(
    'SELECT id_store FROM public.stores WHERE is_listed ORDER BY display_order NULLS LAST, nama_cabang, id_store LIMIT 1'
  );
  return rows[0]?.id_store ?? null;
};
