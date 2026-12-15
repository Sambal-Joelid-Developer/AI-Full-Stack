// Empat tahapan laporan harian. Dipakai menu samping, judul halaman, dan tombol lanjut.
export const REPORT_STEPS = [
  {
    id: 1,
    name: "Buka Toko",
    path: "/pic/dashboard",
    title: "Buka Toko",
    description: "Catat stok awal sebelum toko buka. Hitung stok fisik di freezer dan gudang.",
  },
  {
    id: 2,
    name: "Kiriman",
    path: "/pic/kiriman",
    title: "Kiriman Bahan Baku",
    description: "Catat bahan yang datang hari ini. Boleh diisi beberapa kali setiap ada kiriman.",
  },
  {
    id: 3,
    name: "Closing",
    path: "/pic/closing",
    title: "Closing",
    description: "Isi saat toko tutup. Pemakaian stok dihitung otomatis dari pesanan.",
  },
  {
    id: 4,
    name: "Kirim Laporan",
    path: "/pic/report",
    title: "Kirim Laporan Harian",
    description: "Cek sekali lagi. Setelah dikirim, laporan langsung masuk ke Admin Pusat.",
  },
];
