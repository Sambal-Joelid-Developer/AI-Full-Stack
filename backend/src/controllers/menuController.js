import * as menuService from '../services/menuService.js';
import {
  copyMenuSchema, createMenuSchema, publicMenuSchema, storePriceSchema, storeQuerySchema, updateMenuSchema,
} from '../utils/menuValidators.js';
import { validate } from '../utils/validate.js';

// Publik: menu satu cabang. Tanpa ?store= dipakai cabang pertama yang tampil di website.
export const listMenuItems = async (req, res) => {
  const { store, items } = await menuService.getPublicMenu(validate(publicMenuSchema, req.query).store);
  res.json({ status: 'success', data: items, store });
};

export const showAdminMenu = async (req, res) => {
  const { store } = validate(storeQuerySchema, req.query);
  res.json({ status: 'success', data: await menuService.getAdminMenu(store) });
};

export const addMenuItem = async (req, res) => {
  const data = await menuService.addMenu(validate(createMenuSchema, req.body));
  res.status(201).json({ status: 'success', message: 'Menu ditambahkan.', data });
};

export const editMenuItem = async (req, res) => {
  const data = await menuService.editMenu(req.params.id, validate(updateMenuSchema, req.body));
  res.json({ status: 'success', message: 'Menu tersimpan.', data });
};

export const deleteMenuItem = async (req, res) => {
  await menuService.removeMenu(req.params.id);
  res.json({ status: 'success', message: 'Menu dihapus dari semua cabang.' });
};

export const setMenuPrice = async (req, res) => {
  const data = await menuService.setStorePrice(req.params.id, req.params.id_store, validate(storePriceSchema, req.body));
  res.json({ status: 'success', message: 'Harga cabang tersimpan.', data });
};

export const unlistMenuItem = async (req, res) => {
  await menuService.unlistFromStore(req.params.id, req.params.id_store);
  res.json({ status: 'success', message: 'Menu dilepas dari cabang ini.' });
};

export const copyMenu = async (req, res) => {
  const data = await menuService.copyMenu(validate(copyMenuSchema, req.body));
  res.json({ status: 'success', message: `${data.added} menu disalin.`, data });
};
