import Joi from 'joi';
import { getOperationalDate, isValidDate, shiftDate } from './reportDate.js';

const MAX_DAYS_BACK = 30;

const MESSAGES = {
  'any.only': '{#label} tidak dikenal.',
  'any.required': '{#label} wajib dikirim.',
  'array.base': '{#label} harus berupa daftar.',
  'array.max': '{#label} terlalu banyak, maksimal {#limit} baris.',
  'array.unique': '{#label} ada yang dobel.',
  'number.base': '{#label} harus berupa angka.',
  'number.greater': '{#label} harus lebih dari {#limit}.',
  'number.integer': '{#label} harus angka bulat.',
  'number.max': '{#label} terlalu besar.',
  'number.min': '{#label} tidak boleh kurang dari {#limit}.',
  'string.empty': '{#label} wajib diisi.',
  'string.max': '{#label} terlalu panjang, maksimal {#limit} huruf.',
  'string.pattern.base': '{#label} harus memakai format 24 jam, contoh 09:30.',
};

const id = Joi.string().max(80).required();
const text = (label, max = 200) => Joi.string().trim().max(max).label(label);
const time = (label) => Joi.string().pattern(/^([01]\d|2[0-3]):[0-5]\d$/).label(label);
const quantity = (label) => Joi.number().min(0).max(100_000).label(label);
const money = (label) => Joi.number().integer().min(0).max(1_000_000_000).label(label);
const rows = (max, columns) => Joi.array().max(max).unique('id').items(Joi.object({ id, ...columns })).required();

// Laporan disimpan sambil diisi, jadi isian yang masih kosong ('') tetap diterima.
// Kelengkapannya baru ditagih saat laporan dikirim.
const orEmpty = (schema) => schema.allow('').required();

const closing = Joi.object({
  opening: Joi.object({
    time: orEmpty(time('Jam toko dibuka')),
    staff: orEmpty(text('Nama petugas')),
  }).required(),
  stocks: rows(50, {
    name: text('Nama bahan', 60).required(),
    unit: text('Satuan bahan', 20).required(),
    initial: orEmpty(quantity('Stok awal')),
    note: orEmpty(text('Catatan stok awal')),
    actual: orEmpty(quantity('Stok akhir')),
    reason: orEmpty(text('Alasan selisih')),
    isCustom: Joi.boolean(),
  }),
  stockDeliveries: rows(100, {
    time: time('Jam datang kiriman').required(),
    materialId: id,
    quantity: quantity('Jumlah kiriman').greater(0).required(),
    source: text('Asal kiriman', 60).required(),
  }),
  noDeliveryToday: Joi.boolean().required(),
  orders: rows(500, {
    customer: text('Nama pelanggan', 100).required(),
    type: text('Jenis pesanan', 40).required(),
    lele: quantity('Jumlah Lele').required(),
    ayam: quantity('Jumlah Ayam').required(),
    bandeng: quantity('Jumlah Bandeng').required(),
    nasi: quantity('Jumlah Nasi').required(),
    payment: Joi.valid('Tunai', 'QRIS', 'Transfer').required().label('Metode pembayaran'),
    amount: money('Total pembayaran').required(),
  }),
  deliveries: rows(10, {
    name: text('Nama aplikasi ojol', 40).required(),
    orders: orEmpty(quantity('Jumlah pesanan ojol').integer()),
    sales: orEmpty(money('Penjualan ojol')),
    fee: Joi.number().min(0).max(100).allow(null).label('Potongan ojol'),
  }),
  expenses: rows(100, {
    description: orEmpty(text('Keterangan pengeluaran')),
    amount: orEmpty(money('Nominal pengeluaran')),
  }),
}).required().custom((value, helpers) => {
  const materialIds = value.stocks.map((stock) => stock.id);
  return value.stockDeliveries.every(({ materialId }) => materialIds.includes(materialId))
    ? value
    : helpers.message('Ada kiriman yang bahannya tidak terdaftar di Buka Toko.');
});

const versi = Joi.number().integer().min(1).required();

const tanggal = Joi.string().required().label('Tanggal').custom((value, helpers) => (
  isValidDate(value) ? value : helpers.message('Tanggal laporan tidak valid.')
));

const tanggalBaru = tanggal.custom((value, helpers) => {
  const today = getOperationalDate();
  if (value > today) return helpers.message('Laporan untuk besok belum bisa diisi.');
  if (value < shiftDate(today, -MAX_DAYS_BACK)) {
    return helpers.message(`Laporan cuma bisa dibuat sampai ${MAX_DAYS_BACK} hari ke belakang.`);
  }
  return value;
});

const schema = (keys) => Joi.object(keys).required().messages(MESSAGES).options({
  stripUnknown: true,
  errors: { wrap: { label: false } },
});

export const reportDateSchema = schema({ date: tanggal });
export const createReportSchema = schema({ tanggal: tanggalBaru, closing });
export const saveReportSchema = schema({ versi, closing });
export const submitReportSchema = schema({ versi });
export const revisionSchema = schema({ catatan: text('Catatan revisi', 500).required() });
