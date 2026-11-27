# Panduan Revisi Landing Page Sambal Joelid

Dokumen ini khusus untuk membantu revisi konten landing page pelanggan.

## Prasyarat

Gunakan Node.js `>=22.22.0` sesuai kebutuhan `react-router` di project saat ini.

## Lokasi file yang sering direvisi

| Kebutuhan | File |
| --- | --- |
| Nama menu, kategori, deskripsi, emoji/foto, harga | `src/features/landing_page/data/menuData.js` |
| Nama cabang, area, alamat, jam operasional | `src/features/landing_page/data/branchData.js` |
| Pertanyaan dan jawaban FAQ | `src/features/landing_page/data/faqData.js` |
| Sejarah/timeline usaha | `src/features/landing_page/data/aboutData.js` |
| Susunan section, teks hero, tombol, dan interaksi | `src/features/landing_page/pages/LandingPage.jsx` |
| Warna, font, ukuran, jarak, layout, breakpoint responsive | `src/features/landing_page/pages/LandingPage.css` |
| Ikon dan komponen visual reusable | `src/features/landing_page/components/index.jsx` |
| Metadata browser (judul/tab/description) | `index.html` |

## Cara mengubah harga menu

Buka `src/features/landing_page/data/menuData.js`, lalu isi properti `price` dengan angka Rupiah tanpa titik atau simbol.

```js
{
  id: 1,
  name: "Pecel Lele",
  category: "Lauk",
  emoji: "🐟",
  description: "Gurih dan renyah",
  price: 18000,
}
```

Jika harga belum dikonfirmasi, biarkan `price: null`. Website akan menampilkan teks "Harga segera diperbarui".

## Cara mengubah data cabang

Edit objek cabang di `data/branchData.js`. Pastikan nama, alamat, area, dan jam operasional berasal dari informasi resmi. Peta saat ini masih ilustrasi; koordinat dan integrasi peta belum diaktifkan.

## Sebelum push

Jalankan perintah dari folder `frontend`:

```bash
npm ci
npm run lint
npm run build
```

Kemudian cek tampilan di browser, khususnya desktop dan mobile. Jangan commit file `.env`, token, credential, atau perubahan milik fitur Admin/PIC yang tidak terkait landing page.

## Catatan integrasi

Data menu/cabang/FAQ/sejarah saat ini adalah data dummy atau placeholder. Hubungkan ke API setelah kontrak endpoint dan data resmi dari backend tersedia. Tombol Login, Riwayat, pemesanan, bantuan WhatsApp, dan petunjuk arah masih berupa placeholder/interaksi sementara.
