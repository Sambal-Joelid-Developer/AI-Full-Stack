import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createUser, findUserByEmail, findUserById } from '../models/userModel.js';
import { getRedirectUrlByRole } from '../utils/validators.js';

export const registerNewUser = async ({ role, nama_lengkap, email, no_whatsapp, id_store, password }) => {
  const existingUser = await findUserByEmail(email);
  if (existingUser) {
    const error = new Error('Email sudah terdaftar. Silakan gunakan email lain atau masuk.');
    error.statusCode = 409;
    throw error;
  }

  const password_hash = await bcrypt.hash(password, 10);

  return createUser({
    nama_lengkap,
    email,
    no_whatsapp,
    password_hash,
    role,
    id_store: role === 'pic_cabang' ? id_store : null,
  });
};

export const authenticateUser = async ({ email, password, remember_me }) => {
  const user = await findUserByEmail(email);
  if (!user) {
    const error = new Error('Email atau kata sandi salah.');
    error.statusCode = 401;
    throw error;
  }

  if (user.status !== 'active') {
    const error = new Error('Akun Anda belum aktif. Hubungi Admin Pusat.');
    error.statusCode = 403;
    throw error;
  }

  const isPasswordValid = await bcrypt.compare(password, user.password_hash);
  if (!isPasswordValid) {
    const error = new Error('Email atau kata sandi salah.');
    error.statusCode = 401;
    throw error;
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

  return {
    access_token: token,
    id_user: user.id_user,
    nama_lengkap: user.nama_lengkap,
    role: user.role,
    id_store: user.id_store,
    nama_cabang: user.nama_cabang,
    redirect_url: getRedirectUrlByRole(user.role),
  };
};

export const getUserProfile = async (idUser) => {
  const profile = await findUserById(idUser);
  if (!profile) {
    const error = new Error('Pengguna tidak ditemukan.');
    error.statusCode = 404;
    throw error;
  }
  return profile;
};