import Joi from 'joi';
import { httpError } from './httpError.js';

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
  'object.min': 'Tidak ada yang diubah.',
  'string.email': 'Format email tidak valid.',
  'string.empty': '{#label} wajib diisi.',
  'string.max': '{#label} terlalu panjang, maksimal {#limit} huruf.',
  'string.min': '{#label} minimal {#limit} karakter.',
  'string.pattern.base': '{#label} harus memakai format 24 jam, contoh 09:30.',
};

// Semua skema laporan dan admin memakai pesan yang sama. Isian yang tidak dikenal dibuang.
export const schema = (keys) => Joi.object(keys).required().messages(MESSAGES).options({
  stripUnknown: true,
  errors: { wrap: { label: false } },
});

export const validate = (rules, data) => {
  const { error, value } = rules.validate(data ?? {});
  if (error) throw httpError(400, error.details[0].message);
  return value;
};

const UUID = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i;
export const isUuid = (value) => UUID.test(value);
