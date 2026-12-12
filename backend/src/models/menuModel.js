import pool from '../config/db.js';

export const getMenuItems = async () => {
  const { rows } = await pool.query(`
    SELECT id_menu_item::text AS id, name, category, price_idr AS price
    FROM public.menu_items
    ORDER BY display_order, id_menu_item
  `);
  return rows;
};
