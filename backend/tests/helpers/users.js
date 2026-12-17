import jwt from 'jsonwebtoken';

let nomor = 0;

// Buat akun langsung di database sementara, lalu kembalikan header login-nya.
export const buatAkun = async (pool, { role, id_store = null, nama_lengkap = 'Budi Santoso' }) => {
  nomor += 1;
  const { rows: [user] } = await pool.query(
    `INSERT INTO users (nama_lengkap, email, no_whatsapp, password_hash, role, id_store)
     VALUES ($1, $2, '081234567890', 'tidak-dipakai', $3, $4)
     RETURNING id_user, role, id_store`,
    [nama_lengkap, `akun-${nomor}@example.com`, role, id_store],
  );

  return { ...user, Authorization: `Bearer ${jwt.sign(user, process.env.JWT_SECRET, { expiresIn: '1h' })}` };
};
