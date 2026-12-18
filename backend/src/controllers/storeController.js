import { getListedStores } from '../models/storeModel.js';
import { imageUrl } from '../utils/imageType.js';

export const listStores = async (_req, res) => {
  try {
    const stores = await getListedStores();
    // ID foto cukup untuk admin; website memakai alamat fotonya.
    const data = stores.map(({ id_image, ...store }) => ({ ...store, image_url: imageUrl(id_image) }));
    res.json({ status: 'success', data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error', message: 'Gagal memuat daftar cabang.' });
  }
};
