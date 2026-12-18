// Pemeriksaan form halaman Admin. Pesannya sama dengan Joi di backend, jadi admin melihat kalimat yang sama
// entah salahnya ketahuan di browser atau di server.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^08[0-9]{8,12}$/;
const GOFOOD = /^https:\/\/(gofood\.co\.id|gofood\.link)(\/|\?|$)/;
const MAPS = /^https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|(www\.)?google\.(com|co\.id)\/maps)(\/|\?|$)/;

function text(value, label, min) {
  const clean = value.trim();
  if (!clean) return `${label} wajib diisi.`;
  if (clean.length < min) return `${label} minimal ${min} karakter.`;
  return null;
}

function email(value) {
  if (!value.trim()) return "Email wajib diisi.";
  return EMAIL.test(value.trim()) ? null : "Format email tidak valid.";
}

function phone(value) {
  if (!value.trim()) return "Nomor WhatsApp wajib diisi.";
  return PHONE.test(value.trim()) ? null : "Nomor WhatsApp harus diawali 08 (10-14 digit).";
}

export function checkPassword(value) {
  if (!value) return "Kata sandi wajib diisi.";
  return value.length < 8 ? "Kata sandi minimal 8 karakter." : null;
}

function mapsUrl(value) {
  const clean = value.trim();
  if (!clean || MAPS.test(clean)) return null;
  return "Link Google Maps harus diawali https://maps.app.goo.gl/ atau https://www.google.com/maps.";
}

function gofoodUrl(value) {
  const clean = value.trim();
  if (!clean || GOFOOD.test(clean)) return null;
  return "Link GoFood harus diawali https://gofood.co.id/ atau https://gofood.link/.";
}

const onlyErrors = (errors) => Object.fromEntries(Object.entries(errors).filter(([, message]) => message));

export const checkPic = (values) => onlyErrors({
  nama_lengkap: text(values.nama_lengkap, "Nama lengkap", 3),
  email: email(values.email),
  no_whatsapp: phone(values.no_whatsapp),
  password: checkPassword(values.password),
});

export const checkBranch = (values) => onlyErrors({
  nama_cabang: text(values.nama_cabang, "Nama cabang", 3),
  alamat: text(values.alamat, "Alamat", 5),
  maps_url: mapsUrl(values.maps_url),
  gofood_url: gofoodUrl(values.gofood_url),
});

export const checkSimulation = (values) => onlyErrors({
  nama: text(values.nama, "Nama pelanggan", 2),
  no_whatsapp: phone(values.no_whatsapp),
  isi: values.isi.trim() ? null : "Isi pesan wajib diisi.",
});

export function checkRecapRange({ from, to }, maxDays = 92) {
  if (!from || !to) return "Pilih tanggal awal dan tanggal akhir.";
  if (from > to) return "Tanggal awal harus sama dengan atau sebelum tanggal akhir.";
  const days = (Date.parse(to) - Date.parse(from)) / 86_400_000 + 1;
  return days > maxDays ? `Rentang rekap maksimal ${maxDays} hari.` : null;
}

// Harga ditulis angka saja (keyboard angka di HP). Titik ribuan boleh ikut diketik.
export function readPrice(value) {
  const clean = String(value ?? "").replace(/\./g, "").trim();
  return /^\d{1,8}$/.test(clean) ? Number(clean) : null;
}

export function checkPrice(value) {
  if (!String(value ?? "").trim()) return "Harga wajib diisi.";
  return readPrice(value) === null ? "Harga harus angka bulat, tanpa Rp." : null;
}

export const checkMenu = (values) => onlyErrors({
  name: text(values.name, "Nama menu", 2),
  category: values.category ? null : "Pilih kategori.",
});
