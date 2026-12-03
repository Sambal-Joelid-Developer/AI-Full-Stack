import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import Joi from 'joi';

import pool from './config/db.js';
import { verifyToken } from './middlewares/authMiddleware.js';

dotenv.config();
const app = express();

// CORS & JSON Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json());

// Joi Validation Schemas
const registerSchema = Joi.object({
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

const loginSchema = Joi.object({
  email: Joi.string().trim().email().required().messages({
    'string.empty': 'Email wajib diisi.',
    'string.email': 'Format email tidak valid.',
  }),
  password: Joi.string().required().messages({
    'string.empty': 'Kata sandi wajib diisi.',
  }),
  remember_me: Joi.boolean().default(false),
});

const getRedirectUrl = (role) => {
  if (role === 'admin_pusat') return '/admin/dashboard';
  if (role === 'pic_cabang') return '/pic/laporan';
  return '/menu';
};

// API Routes
app.get('/api/v1/stores', async (_req, res) => {
  try {
    const result = await pool.query('SELECT id_store, nama_cabang FROM stores ORDER BY nama_cabang ASC');
    res.json({ status: 'success', data: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error', message: 'Gagal memuat daftar cabang.' });
  }
});

// Shared Signup/Register Handler
const handleRegister = async (req, res) => {
  try {
    const { error, value } = registerSchema.validate(req.body, { abortEarly: false });
    if (error) {
      return res.status(400).json({
        status: 'fail',
        message: error.details[0].message,
        errors: error.details.reduce((acc, cur) => ({ ...acc, [cur.path[0]]: cur.message }), {}),
      });
    }

    const { role, nama_lengkap, email, no_whatsapp, id_store, password } = value;

    const existing = await pool.query('SELECT id_user FROM users WHERE email = $1', [email.toLowerCase()]);
    if (existing.rows.length > 0) {
      return res.status(409).json({
        status: 'fail',
        message: 'Email sudah terdaftar. Silakan gunakan email lain atau masuk.',
      });
    }

    const password_hash = await bcrypt.hash(password, 10);

    const insertQuery = `
      INSERT INTO users (nama_lengkap, email, no_whatsapp, password_hash, role, id_store)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id_user, nama_lengkap, email, role, id_store, status, created_at
    `;
    const newUser = await pool.query(insertQuery, [
      nama_lengkap,
      email.toLowerCase(),
      no_whatsapp,
      password_hash,
      role,
      role === 'pic_cabang' ? id_store : null,
    ]);

    res.status(201).json({
      status: 'success',
      message: 'Pendaftaran berhasil! Silakan masuk menggunakan akun Anda.',
      data: newUser.rows[0],
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error', message: 'Terjadi kesalahan pada server.' });
  }
};

app.post('/api/v1/auth/signup', handleRegister);
app.post('/api/v1/auth/register', handleRegister);

app.post('/api/v1/auth/login', async (req, res) => {
  try {
    const { error, value } = loginSchema.validate(req.body, { abortEarly: false });
    if (error) {
      return res.status(400).json({
        status: 'fail',
        message: error.details[0].message,
      });
    }

    const { email, password, remember_me } = value;

    const userResult = await pool.query(
      `SELECT u.*, s.nama_cabang 
       FROM users u 
       LEFT JOIN stores s ON u.id_store = s.id_store 
       WHERE u.email = $1`,
      [email.toLowerCase()]
    );

    if (userResult.rows.length === 0) {
      return res.status(401).json({
        status: 'fail',
        message: 'Email atau kata sandi salah.',
      });
    }

    const user = userResult.rows[0];

    if (user.status !== 'active') {
      return res.status(403).json({
        status: 'fail',
        message: 'Akun Anda belum aktif. Hubungi Admin Pusat.',
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      return res.status(401).json({
        status: 'fail',
        message: 'Email atau kata sandi salah.',
      });
    }

    const token = jwt.sign(
      {
        id_user: user.id_user,
        role: user.role,
        id_store: user.id_store,
      },
      process.env.JWT_SECRET,
      { expiresIn: remember_me ? '7d' : '1d' }
    );

    res.status(200).json({
      status: 'success',
      message: `Selamat datang, ${user.nama_lengkap}!`,
      data: {
        access_token: token,
        id_user: user.id_user,
        nama_lengkap: user.nama_lengkap,
        role: user.role,
        id_store: user.id_store,
        nama_cabang: user.nama_cabang,
        redirect_url: getRedirectUrl(user.role),
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error', message: 'Terjadi kesalahan pada server.' });
  }
});

app.get('/api/v1/auth/me', verifyToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id_user, u.nama_lengkap, u.email, u.no_whatsapp, u.role, u.id_store, s.nama_cabang
       FROM users u
       LEFT JOIN stores s ON u.id_store = s.id_store
       WHERE u.id_user = $1`,
      [req.user.id_user]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ status: 'fail', message: 'Pengguna tidak ditemukan.' });
    }
    res.json({ status: 'success', data: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error', message: 'Gagal memuat profil pengguna.' });
  }
});

// Startup Function
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    const result = await pool.query('SELECT NOW()');
    console.log('Database Connected:', result.rows[0].now);
  } catch (err) {
    console.error('Failed to Connect Database:', err);
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer();