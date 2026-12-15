# Panduan Landing Page Sambal Joelid

Landing Page tersedia di route `/`. Halaman ini menampilkan menu, cabang, riwayat contoh, informasi usaha, FAQ, dan bantuan. Tombol **Login** membuka `/login`.

## Menjalankan halaman

Gunakan Node.js minimal `22.22.0`. Dari folder `frontend`, jalankan:

```bash
npm ci
npm run dev
```

Menu dan cabang diambil dari backend, sedangkan FAQ dan cerita usaha dibaca dari file lokal. Tanpa backend halaman tetap terbuka, tapi menu dan cabangnya menampilkan pesan gagal memuat. Tombol tambah menu menyimpan jumlah pilihan selama halaman terbuka. Aksi riwayat, pemesanan per cabang, petunjuk arah, dan WhatsApp menampilkan notifikasi sementara. Peta menggunakan posisi ilustrasi.

## Lokasi perubahan

| Kebutuhan | File |
| --- | --- |
| Urutan bagian halaman | [LandingPage.jsx](src/features/landing_page/pages/LandingPage.jsx) |
| Hero, navigasi, dan Login | [LandingHero.jsx](src/features/landing_page/components/LandingHero.jsx) |
| Kategori, kartu menu, dan jumlah pilihan | [MenuSection.jsx](src/features/landing_page/components/MenuSection.jsx), [useMenu.js](src/hooks/useMenu.js) |
| Daftar cabang, pencarian, tombol lokasi, dan peta | [BranchSection.jsx](src/features/landing_page/components/BranchSection.jsx), [useBranches.js](src/hooks/useBranches.js) |
| Riwayat, Tentang Kami, dan Bantuan | [LandingInfo.jsx](src/features/landing_page/components/LandingInfo.jsx) |
| FAQ dan footer | [FaqSection.jsx](src/features/landing_page/components/FaqSection.jsx), [LandingFooter.jsx](src/features/landing_page/components/LandingFooter.jsx) |
| Ikon, judul bagian, dan notifikasi | [Komponen bersama](src/features/landing_page/components/index.jsx), [useLandingNotice.js](src/hooks/useLandingNotice.js) |
| Styling dan metadata browser | [LandingPage.css](src/features/landing_page/pages/LandingPage.css), [index.html](index.html) |

Komponen menangani tampilan dan aksi pengguna. Hook menangani status pemilihan menu, pencarian cabang, izin lokasi, dan durasi notifikasi. Nama kelas dan ID seperti `#menu` dan `#cabang` juga dipakai oleh styling serta navigasi dalam halaman.

## Memperbarui data

- **Menu.** Diambil dari tabel menu lewat `GET /api/v1/menu`, dipanggil di [useMenu.js](src/hooks/useMenu.js).
- **Cabang.** Diambil dari tabel `stores` lewat `GET /api/v1/stores`, dipanggil di [useBranches.js](src/hooks/useBranches.js).
- **FAQ dan cerita usaha.** Edit [faqData.js](src/data/faqData.js) atau [aboutData.js](src/data/aboutData.js).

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
