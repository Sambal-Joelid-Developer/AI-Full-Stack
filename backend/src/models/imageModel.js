import pool from '../config/db.js';

export const saveImage = async ({ mime, data }) => {
  const result = await pool.query(
    'INSERT INTO public.images (mime, data, size) VALUES ($1, $2, $3) RETURNING id_image',
    [mime, data, data.length]
  );
  return result.rows[0];
};

export const findImage = async (idImage) => {
  const result = await pool.query('SELECT mime, data FROM public.images WHERE id_image = $1', [idImage]);
  return result.rows[0] ?? null;
};
