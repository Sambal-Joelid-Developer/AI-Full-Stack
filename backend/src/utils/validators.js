//use Joi for validation
import Joi from 'joi';

export const registerSchema = Joi.object({
  role: Joi.string().valid('customer', 'pic_cabang', 'admin_pusat').required(),
  nama_lengkap: Joi.string().trim().min(3).max(120).required().messages({
    'string.empty': 'Nama lengkap wajib diisi.',
    'string.min': 'Nama lengkap minimal 3 karakter.',
  }),
  email: Joi.string().trim().email().required().messages({
    'string.empty': 'Email wajib diisi.',
    'string.email': 'Format email tidak valid.',
  }),
  no_whatsapp: Joi.string().trim().pattern(/^08[0-9]{8,12}$/).required().messages({
    'string.empty': 'Nomor WhatsApp wajib diisi.',
    'string.pattern.base': 'Nomor WhatsApp harus diawali 08 (10-14 digit).',
  }),
  id_store: Joi.when('role', {
    is: 'pic_cabang',
    then: Joi.string().trim().required().messages({
      'any.required': 'PIC Cabang wajib memilih cabang yang dipegang.',
      'string.empty': 'PIC Cabang wajib memilih cabang yang dipegang.',
    }),
    otherwise: Joi.any().strip(),
  }),
  password: Joi.string().min(8).required().messages({
    'string.empty': 'Kata sandi wajib diisi.',
    'string.min': 'Kata sandi minimal 8 karakter.',
  }),
  confirm_password: Joi.string().valid(Joi.ref('password')).required().messages({
    'any.only': 'Belum sama dengan kata sandi di sebelah.',
    'string.empty': 'Konfirmasi kata sandi wajib diisi.',
  }),
});

export const loginSchema = Joi.object({
  email: Joi.string().trim().email().required().messages({
    'string.empty': 'Email wajib diisi.',
    'string.email': 'Format email tidak valid.',
  }),
  password: Joi.string().required().messages({
    'string.empty': 'Kata sandi wajib diisi.',
  }),
  remember_me: Joi.boolean().default(false),
});

export const getRedirectUrlByRole = (role) => {
  if (role === 'admin_pusat') return '/admin/dashboard';
  if (role === 'pic_cabang') return '/pic/dashboard';
  return '/menu';
};