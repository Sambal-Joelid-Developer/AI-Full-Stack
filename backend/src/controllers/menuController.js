import { getMenuItems } from '../models/menuModel.js';

export const listMenuItems = async (_req, res) => {
  try {
    res.json({ status: 'success', data: await getMenuItems() });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error', message: 'Gagal memuat menu.' });
  }
};
