# Panduan Landing Page Sambal Joelid

Landing Page tersedia di route `/`. Halaman ini menampilkan menu, cabang, riwayat contoh, informasi usaha, FAQ, dan bantuan. Tombol **Login** membuka `/login`.

## Menjalankan halaman

Gunakan Node.js minimal `22.22.0`. Dari folder `frontend`, jalankan:

```bash
npm ci
npm run dev
```

Landing Page bisa dibuka tanpa backend. Menu, cabang, FAQ, dan cerita usaha dibaca dari file lokal. Tombol tambah menu menyimpan jumlah pilihan selama halaman terbuka. Aksi riwayat, pemesanan per cabang, petunjuk arah, dan WhatsApp menampilkan notifikasi sementara. Peta menggunakan posisi ilustrasi.

## Lokasi perubahan

| Kebutuhan | File |
| --- | --- |
| Urutan bagian halaman | [LandingPage.jsx](src/features/landing_page/pages/LandingPage.jsx) |
| Hero, navigasi, dan Login | [LandingHero.jsx](src/features/landing_page/components/LandingHero.jsx) |
| Kategori, kartu menu, dan jumlah pilihan | [MenuSection.jsx](src/features/landing_page/components/MenuSection.jsx), [useMenu.js](src/features/landing_page/hooks/useMenu.js) |
| Daftar cabang, pencarian, tombol lokasi, dan peta | [BranchSection.jsx](src/features/landing_page/components/BranchSection.jsx), [useBranches.js](src/features/landing_page/hooks/useBranches.js) |
| Riwayat, Tentang Kami, dan Bantuan | [LandingInfo.jsx](src/features/landing_page/components/LandingInfo.jsx) |
| FAQ dan footer | [FaqSection.jsx](src/features/landing_page/components/FaqSection.jsx), [LandingFooter.jsx](src/features/landing_page/components/LandingFooter.jsx) |
| Ikon, judul bagian, dan notifikasi | [Komponen bersama](src/features/landing_page/components/index.jsx), [useLandingNotice.js](src/features/landing_page/hooks/useLandingNotice.js) |
| Styling dan metadata browser | [LandingPage.css](src/features/landing_page/pages/LandingPage.css), [index.html](index.html) |

Komponen menangani tampilan dan aksi pengguna. Hook menangani status pemilihan menu, pencarian cabang, izin lokasi, dan durasi notifikasi. Nama kelas dan ID seperti `#menu` dan `#cabang` juga dipakai oleh styling serta navigasi dalam halaman.

## Memperbarui data

- **Menu.** Edit [menuData.js](src/features/landing_page/data/menuData.js). Gunakan ID unik dan kategori yang terdaftar. Simpan harga sebagai angka Rupiah, misalnya `18000`. Nilai `null` menampilkan **Harga segera diperbarui**.
- **Cabang.** Edit [branchData.js](src/features/landing_page/data/branchData.js). Isi nama, area, alamat, dan jam operasional resmi. `mapPosition` adalah posisi penanda ilustrasi dalam CSS, sedangkan koordinat untuk peta resmi perlu disediakan terpisah.
- **FAQ dan cerita usaha.** Edit [faqData.js](src/features/landing_page/data/faqData.js) atau [aboutData.js](src/features/landing_page/data/aboutData.js).

## Handoff integrasi

| Area | Langkah integrasi |
| --- | --- |
| Cabang | `GET /api/v1/stores` saat ini mengembalikan `id_store` dan `nama_cabang`. Sepakati respons yang juga memuat alamat, area, jam buka, dan koordinat untuk kartu cabang dan peta resmi. |
| Menu | Sepakati API katalog, ID produk, harga, dan ketersediaan per cabang. Setelah API tersedia, pertahankan fungsi filter di hook dan tangani loading, error, serta hasil kosong pada tampilan. |
| Pemesanan dan riwayat | Tentukan route dan kontrak pesanan pelanggan. Backend perlu memeriksa identitas pelanggan, cabang, harga, dan ketersediaan saat menyimpan transaksi. |
| Kontak dan arah | Isi tautan resmi WhatsApp dan peta setelah tim mengonfirmasi datanya. |

## Pengecekan sebelum push

```bash
npx eslint src/features/landing_page
npm run build
```

Cek navigasi desktop dan ponsel, tautan Login, pergantian kategori, penambahan pilihan, pencarian cabang dengan dan tanpa hasil, serta buka-tutup FAQ. Periksa file yang akan di-stage dengan `git diff --cached`.
