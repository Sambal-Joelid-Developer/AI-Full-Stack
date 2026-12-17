import bcrypt from 'bcryptjs';
import { createUser, findUserByEmail, updateUserPassword } from '../models/userModel.js';

// Hanya untuk scripts/createAdmin.js. Jangan disambungkan ke route mana pun.
export const saveAdminAccount = async ({ nama_lengkap, email, no_whatsapp, password }) => {
  const existingUser = await findUserByEmail(email);
  if (existingUser && existingUser.role !== 'admin_pusat') {
    throw new Error('Email ini sudah dipakai akun lain. Pakai email yang berbeda.');
  }

  const password_hash = await bcrypt.hash(password, 10);

  if (existingUser) {
    await updateUserPassword(existingUser.id_user, password_hash);
    return { created: false, email: existingUser.email };
  }

  const newUser = await createUser({
    nama_lengkap,
    email,
    no_whatsapp,
    password_hash,
    role: 'admin_pusat',
    id_store: null,
  });
  return { created: true, email: newUser.email };
};
