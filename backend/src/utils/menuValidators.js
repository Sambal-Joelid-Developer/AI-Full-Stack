import Joi from 'joi';
import { schema } from './validate.js';

export const MENU_CATEGORIES = ['Nasi', 'Lauk', 'Sayur', 'Mie', 'Minuman'];

const storeId = Joi.string().trim().max(50).label('Cabang');
const name = Joi.string().trim().min(2).max(80).label('Nama menu');
const category = Joi.valid(...MENU_CATEGORIES).label('Kategori');
const price = Joi.number().integer().min(0).max(10000000).label('Harga');
const imageId = Joi.string().guid().allow(null).label('Foto');

export const storeQuerySchema = schema({ store: storeId.required() });
export const publicMenuSchema = schema({ store: storeId });

export const createMenuSchema = schema({
  name: name.required(),
  category: category.required(),
  id_image: imageId.default(null),
  stores: Joi.array().items(schema({ id_store: storeId.required(), price: price.required() }))
    .min(1).max(50).unique('id_store').required().label('Cabang yang menjual')
    .messages({ 'array.min': 'Pilih minimal satu cabang yang menjual menu ini.' }),
});
export const updateMenuSchema = schema({ name, category, id_image: imageId }).min(1);
export const storePriceSchema = schema({ price: price.required(), available: Joi.boolean().required().label('Status tersedia') });
export const copyMenuSchema = schema({ from: storeId.required(), to: storeId.required() }).custom((value, helpers) => (
  value.from === value.to ? helpers.message('Pilih cabang asal yang berbeda.') : value
));
