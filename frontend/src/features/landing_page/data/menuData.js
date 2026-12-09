// ============================================================
// MENU & KATEGORI — EDIT DATA MENU DI FILE INI
// Ganti nama, kategori, emoji/foto, deskripsi, dan harga sesuai
// daftar menu resmi Sambal Joelid.
// price: isi angka Rupiah (contoh: 18000), atau null jika belum
// ada harga resmi. Jangan menebak harga sebelum dikonfirmasi.
// ============================================================

export const ALL_MENU_CATEGORY = "Semua";
export const menuCategories = [ALL_MENU_CATEGORY, "Lauk", "Nasi", "Sayur", "Minuman"];

export const menuItems = [
  {
    id: 1,
    name: "Pecel Lele",
    category: "Lauk",
    emoji: "🐟",
    description: "Gurih dan renyah",
    price: null, // TODO: isi harga resmi dari tim/menu cabang.
  },
  {
    id: 2,
    name: "Ayam Goreng",
    category: "Lauk",
    emoji: "🍗",
    description: "Favorit keluarga",
    price: null,
  },
  {
    id: 3,
    name: "Bandeng Goreng",
    category: "Lauk",
    emoji: "🐟",
    description: "Lauk pilihan",
    price: null,
  },
  {
    id: 4,
    name: "Nasi Putih",
    category: "Nasi",
    emoji: "🍚",
    description: "Teman setiap lauk",
    price: null,
  },
  {
    id: 5,
    name: "Tumis Kangkung",
    category: "Sayur",
    emoji: "🥬",
    description: "Sayur rumahan",
    price: null,
  },
  {
    id: 6,
    name: "Es Teh Manis",
    category: "Minuman",
    emoji: "🧋",
    description: "Segar diminum",
    price: null,
  },
];
