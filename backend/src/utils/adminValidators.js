import Joi from 'joi';
import { getOperationalDate, shiftDate } from './reportDate.js';
import { tanggal } from './reportValidators.js';
import { schema } from './validate.js';
import { registerSchema } from './validators.js';

const MAX_RECAP_DAYS = 92;

const date = tanggal.optional();
const branchId = Joi.string().max(50).label('Cabang');

export const dashboardSchema = schema({ date });
export const forecastSchema = schema({ branchId });
export const monthlyRecapSchema = schema({
  month: Joi.string().pattern(/^20\d{2}-(0[1-9]|1[0-2])$/).required().label('Bulan')
    .messages({ 'string.pattern.base': 'Bulan tidak valid, contoh 2026-12.' }),
  branchId: branchId.required(),
});

// Tanpa tanggal berarti bulan berjalan.
export const recapSchema = schema({ from: date, to: date, branchId }).custom(({ from, to, ...rest }, helpers) => {
  const end = to ?? getOperationalDate();
  const start = from ?? `${end.slice(0, 8)}01`;
  if (start > end) return helpers.message('Tanggal awal harus sama dengan atau sebelum tanggal akhir.');
  if (start < shiftDate(end, 1 - MAX_RECAP_DAYS)) {
    return helpers.message(`Rentang rekap maksimal ${MAX_RECAP_DAYS} hari.`);
  }
  return { ...rest, from: start, to: end };
});

// Aturan nama, email, nomor, dan kata sandi sama dengan halaman daftar.
const person = {
  nama_lengkap: registerSchema.extract('nama_lengkap').label('Nama lengkap'),
  no_whatsapp: registerSchema.extract('no_whatsapp').label('Nomor WhatsApp'),
};
const password = registerSchema.extract('password').label('Kata sandi');
const picStore = Joi.string().max(50).allow(null).label('Cabang');

export const createPicSchema = schema({
  ...person, email: registerSchema.extract('email').label('Email'), id_store: picStore.required(), password,
});
export const updatePicSchema = schema({
  nama_lengkap: person.nama_lengkap.optional(),
  no_whatsapp: person.no_whatsapp.optional(),
  id_store: picStore,
  status: Joi.valid('active', 'inactive').label('Status'),
}).min(1);
export const passwordSchema = schema({ password });

const branchName = Joi.string().trim().min(3).max(100).label('Nama cabang');
const address = Joi.string().trim().min(5).max(300).label('Alamat');
const mapsUrl = Joi.string().trim().max(1000).allow('', null).empty('').label('Link Google Maps')
  .pattern(/^https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|(www\.)?google\.(com|co\.id)\/maps)(\/|\?|$)/)
  .messages({ 'string.pattern.base': 'Link Google Maps harus diawali https://maps.app.goo.gl/ atau https://www.google.com/maps.' });

// Link toko di GoFood, dibuka pelanggan dari kartu cabang. Hanya domain resmi GoFood.
const gofoodUrl = Joi.string().trim().max(1000).allow('', null).empty('').label('Link GoFood')
  .pattern(/^https:\/\/(gofood\.co\.id|gofood\.link)(\/|\?|$)/)
  .messages({ 'string.pattern.base': 'Link GoFood harus diawali https://gofood.co.id/ atau https://gofood.link/.' });
const branchImage = Joi.string().guid().allow(null).label('Foto cabang');

export const createBranchSchema = schema({
  nama_cabang: branchName.required(), alamat: address.required(), maps_url: mapsUrl.default(null),
  gofood_url: gofoodUrl.default(null), id_image: branchImage.default(null),
});
export const updateBranchSchema = schema({
  nama_cabang: branchName, alamat: address, maps_url: mapsUrl, gofood_url: gofoodUrl, id_image: branchImage,
}).min(1);

const waText = Joi.string().trim().max(4096).required().label('Isi pesan');
export const replySchema = schema({ isi: waText });
export const simulationSchema = schema({
  nama: Joi.string().trim().min(2).max(120).required().label('Nama pelanggan'),
  no_whatsapp: person.no_whatsapp,
  isi: waText,
});
export const conversationSchema = schema({
  selesai: Joi.boolean().label('Status selesai'),
  catatan: Joi.string().trim().max(1000).allow('').label('Catatan'),
  mode: Joi.string().valid('ai', 'menunggu', 'admin').label('Mode percakapan'),
}).min(1);
