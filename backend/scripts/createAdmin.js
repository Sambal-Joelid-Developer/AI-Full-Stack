// Bikin akun Admin Pusat dari terminal: npm run admin:create
// Sengaja tidak dibuat endpoint-nya, jadi cuma developer yang pegang akses database yang bisa.
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import pool from '../src/config/db.js';
import { saveAdminAccount } from '../src/services/adminAccountService.js';
import { adminAccountSchema } from '../src/utils/validators.js';

// Saat mengetik kata sandi, huruf yang diketik tidak ikut ditampilkan.
let tersembunyi = false;
const layar = new Writable({
  write(chunk, _encoding, selesai) {
    if (!tersembunyi) process.stdout.write(chunk);
    selesai();
  },
});

const rl = createInterface({ input: process.stdin, output: layar, terminal: Boolean(process.stdin.isTTY) });
rl.on('SIGINT', () => process.exit(130));
const barisInput = rl[Symbol.asyncIterator]();

const tanya = async (label, { rahasia = false } = {}) => {
  rl.setPrompt(`${label}: `);
  rl.prompt();
  tersembunyi = rahasia;
  const { value = '' } = await barisInput.next();
  tersembunyi = false;
  if (rahasia || !process.stdin.isTTY) process.stdout.write('\n');
  return value;
};

try {
  console.log('Buat akun Admin Pusat. Kalau emailnya sudah terdaftar sebagai admin, kata sandinya diganti.\n');

  const { error, value } = adminAccountSchema.validate({
    nama_lengkap: await tanya('Nama lengkap'),
    email: await tanya('Email'),
    no_whatsapp: await tanya('Nomor WhatsApp (boleh dikosongkan)'),
    password: await tanya('Kata sandi (minimal 8 karakter)', { rahasia: true }),
    confirm_password: await tanya('Ulangi kata sandi', { rahasia: true }),
  }, { abortEarly: false });
  if (error) throw new Error(error.details.map(({ message }) => message).join(' '));

  const { created, email } = await saveAdminAccount(value);
  console.log(created ? `Akun admin ${email} berhasil dibuat.` : `Kata sandi ${email} sudah diganti.`);
} catch (err) {
  console.error(`Gagal: ${err.message}`);
  process.exitCode = 1;
} finally {
  rl.close();
  await pool.end();
}
