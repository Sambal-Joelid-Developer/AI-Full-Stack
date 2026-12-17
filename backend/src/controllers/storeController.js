import { getListedStores } from '../models/storeModel.js';

export const listStores = async (_req, res) => {
  try {
    const stores = await getListedStores();
    res.json({ status: 'success', data: stores });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error', message: 'Gagal memuat daftar cabang.' });
  }
};
