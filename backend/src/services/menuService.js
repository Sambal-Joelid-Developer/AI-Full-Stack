import { findBranch } from '../models/storeModel.js';
import {
  copyStoreMenu, createMenuItem, deleteMenuItem, findMenuByName, findMenuItem, getFirstListedStoreId,
  getMenuNotInStore, getStoreMenu, removeFromStore, updateMenuItem, upsertStorePrice,
} from '../models/menuModel.js';
import { httpError } from '../utils/httpError.js';
import { imageUrl } from '../utils/imageType.js';

const NAME_TAKEN = 'Nama menu ini sudah ada.';

const getStore = async (idStore) => {
  if (!await findBranch(idStore)) throw httpError(404, 'Cabang tidak ditemukan.');
};

const getMenu = async (idMenu) => {
  const item = /^\d{1,18}$/.test(String(idMenu)) ? await findMenuItem(idMenu) : null;
  if (!item) throw httpError(404, 'Menu tidak ditemukan.');
  return item;
};

// Halaman publik cukup tahu alamat fotonya; admin juga perlu ID foto untuk form.
const publicItem = ({ id_image, ...item }) => ({ ...item, image_url: imageUrl(id_image) });
const adminItem = (item) => ({ ...item, image_url: imageUrl(item.id_image) });

// Foto yang ditunjuk tidak ada (23503) atau nama bentrok saat disimpan bersamaan (23505).
const catchDb = (error) => {
  if (error.code === '23503') throw httpError(400, 'Foto tidak ditemukan. Unggah ulang fotonya.');
  if (error.code === '23505') throw httpError(409, NAME_TAKEN);
  throw error;
};

export const getPublicMenu = async (store) => {
  const idStore = store ?? await getFirstListedStoreId();
  if (!idStore) return { store: null, items: [] };
  await getStore(idStore);
  return { store: idStore, items: (await getStoreMenu(idStore)).map(publicItem) };
};

export const getAdminMenu = async (idStore) => {
  await getStore(idStore);
  const [items, others] = await Promise.all([getStoreMenu(idStore), getMenuNotInStore(idStore)]);
  return { items: items.map(adminItem), others: others.map(adminItem) };
};

export const addMenu = async (value) => {
  for (const { id_store } of value.stores) await getStore(id_store);
  if (await findMenuByName(value.name)) throw httpError(409, NAME_TAKEN);
  return adminItem(await createMenuItem(value).catch(catchDb));
};

export const editMenu = async (idMenu, value) => {
  const item = await getMenu(idMenu);
  if (value.name && await findMenuByName(value.name, item.id)) throw httpError(409, NAME_TAKEN);
  return adminItem(await updateMenuItem({ ...item, ...value }).catch(catchDb));
};

export const setStorePrice = async (idMenu, idStore, { price, available }) => {
  const item = await getMenu(idMenu);
  await getStore(idStore);
  await upsertStorePrice({ id_store: idStore, id_menu_item: item.id, price, available });
  return { ...adminItem(item), price, available };
};

export const unlistFromStore = async (idMenu, idStore) => {
  const item = await getMenu(idMenu);
  await getStore(idStore);
  await removeFromStore(idStore, item.id);
};

export const removeMenu = async (idMenu) => {
  const item = await getMenu(idMenu);
  await deleteMenuItem(item.id);
};

export const copyMenu = async ({ from, to }) => {
  await getStore(from);
  await getStore(to);
  return { added: await copyStoreMenu(from, to) };
};
