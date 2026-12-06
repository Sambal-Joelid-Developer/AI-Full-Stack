import { registerSchema, loginSchema } from '../utils/validators.js';
import { registerNewUser, authenticateUser, getUserProfile } from '../services/authService.js';

export const signup = async (req, res) => {
  try {
    const { error, value } = registerSchema.validate(req.body, { abortEarly: false });
    if (error) {
      return res.status(400).json({
        status: 'fail',
        message: error.details[0].message,
        errors: error.details.reduce((acc, cur) => ({ ...acc, [cur.path[0]]: cur.message }), {}),
      });
    }

    const newUser = await registerNewUser(value);
    res.status(201).json({
      status: 'success',
      message: 'Pendaftaran berhasil! Silakan masuk menggunakan akun Anda.',
      data: newUser,
    });
  } catch (err) {
    console.error(err);
    res.status(err.statusCode || 500).json({
      status: err.statusCode ? 'fail' : 'error',
      message: err.statusCode ? err.message : 'Terjadi kesalahan pada server.',
    });
  }
};

export const login = async (req, res) => {
  try {
    const { error, value } = loginSchema.validate(req.body, { abortEarly: false });
    if (error) {
      return res.status(400).json({
        status: 'fail',
        message: error.details[0].message,
      });
    }

    const authData = await authenticateUser(value);
    res.status(200).json({
      status: 'success',
      message: `Selamat datang, ${authData.nama_lengkap}!`,
      data: authData,
    });
  } catch (err) {
    console.error(err);
    res.status(err.statusCode || 500).json({
      status: err.statusCode ? 'fail' : 'error',
      message: err.statusCode ? err.message : 'Terjadi kesalahan pada server.',
    });
  }
};

export const getMe = async (req, res) => {
  try {
    const profile = await getUserProfile(req.user.id_user);
    res.json({ status: 'success', data: profile });
  } catch (err) {
    console.error(err);
    res.status(err.statusCode || 500).json({
      status: err.statusCode ? 'fail' : 'error',
      message: err.statusCode ? err.message : 'Gagal memuat profil pengguna.',
    });
  }
};