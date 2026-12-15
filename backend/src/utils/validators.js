//use Joi for validation
import Joi from 'joi';

// Pendaftaran umum cuma untuk customer. role dan id_store dari body dibuang (stripUnknown):
// akun PIC dibuat Admin, akun Admin dibuat developer.
export const registerSchema = Joi.object({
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
  password: Joi.string().min(8).required().messages({
    'string.empty': 'Kata sandi wajib diisi.',
    'string.min': 'Kata sandi minimal 8 karakter.',
  }),
  confirm_password: Joi.string().valid(Joi.ref('password')).required().messages({
    'any.only': 'Belum sama dengan kata sandi di sebelah.',
    'string.empty': 'Konfirmasi kata sandi wajib diisi.',
  }),
}).options({ stripUnknown: true });

// Dipakai script admin:create. Nomor WhatsApp admin boleh dikosongkan.
export const adminAccountSchema = registerSchema.keys({
  no_whatsapp: registerSchema.extract('no_whatsapp').allow(''),
  confirm_password: registerSchema.extract('confirm_password').messages({
    'any.only': 'Kedua kata sandi belum sama.',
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
  return '/';
};
