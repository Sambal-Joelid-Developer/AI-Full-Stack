// Balasan cepat di Inbox WhatsApp. Admin tetap bisa mengubah teksnya sebelum dikirim.
// Alamat situs diambil dari halaman yang sedang dibuka admin, supaya tetap benar kalau domainnya berganti.
const siteAddress = window.location.host;

export const QUICK_REPLIES = [
  "Halo Kak, terima kasih sudah menghubungi Sambal Joelid. Ada yang bisa kami bantu?",
  `Untuk pesan antar, Kakak bisa pesan lewat GoFood cabang terdekat. Daftar cabangnya ada di ${siteAddress}`,
  "Mohon maaf atas ketidaknyamanannya, Kak. Boleh kirim foto pesanan dan nama cabangnya? Kami cek segera.",
  "Terima kasih, Kak. Ditunggu kedatangannya lagi di Sambal Joelid.",
];
