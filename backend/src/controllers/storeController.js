import { getAllStores } from '../models/storeModel.js';

export const listStores = async (_req, res) => {
  try {
    const stores = await getAllStores();
    res.json({ status: 'success', data: stores });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error', message: 'Gagal memuat daftar cabang.' });
  }
};