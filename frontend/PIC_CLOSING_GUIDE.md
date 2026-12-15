# Panduan Laporan Harian PIC Sambal Joelid

PIC Cabang mengisi laporan harian lewat empat langkah. Keempatnya memakai satu laporan yang sama, jadi stok dari Buka Toko dan Kiriman langsung terbaca di Closing.

| Langkah | Alamat | File |
| --- | --- | --- |
| 1. Buka Toko | `/pic/dashboard` | [OpeningPage.jsx](src/features/pic/pages/OpeningPage.jsx) |
| 2. Kiriman | `/pic/kiriman` | [KirimanPage.jsx](src/features/pic/pages/KirimanPage.jsx) |
| 3. Closing | `/pic/closing` | [ClosingPage.jsx](src/features/pic/pages/ClosingPage.jsx) |
| 4. Kirim Laporan | `/pic/report` | [ReportPage.jsx](src/features/pic/pages/ReportPage.jsx) |

## Menjalankan halaman

Gunakan Node.js minimal `22.22.0`. Dari folder `frontend`, jalankan:

```bash
npm ci
npm run dev
```

Login dengan akun PIC di `/login`. Penjagaan login dipasang sekali di induk `/pic` dan `/admin` pada [Router.jsx](src/routes/Router.jsx), jadi halaman baru di bawahnya otomatis ikut terlindungi.

## Aturan laporan

- Satu cabang punya satu laporan per tanggal. Hari operasional berganti jam 4 pagi WIB, karena Closing sering selesai lewat tengah malam.
- Isian tersimpan sendiri satu detik setelah PIC berhenti mengetik. Pindah langkah, ganti tanggal, dan keluar menunggu simpanan selesai dulu.
- Catatan wajib diisi kalau stok awal beda dari sisa kemarin. Alasan wajib diisi kalau stok akhir beda dari hitungan.
- Laporan baru bisa dikirim kalau tiga langkah pertama lengkap. Aturannya ada di [reportProgress.js](src/utils/reportProgress.js) dan dicek ulang server di [reportSummary.js](../backend/src/utils/reportSummary.js). Kalau salah satu diubah, yang satunya ikut diubah.
- Setelah dikirim, laporan terkunci. Kuncinya terbuka lagi kalau Admin menekan **Minta revisi** di detail laporan.

## Struktur kode

Folder di `src/features` hanya berisi `components` dan `pages`. Data, hook, service, dan rumus ada di `src/data`, `src/hooks`, `src/services`, dan `src/utils`.

| File | Tanggung jawab |
| --- | --- |
| [PicLayout.jsx](src/features/pic/components/PicLayout.jsx) | Induk semua halaman PIC. Memegang isi laporan, menu langkah beserta statusnya, dan tombol keluar. |
| [useClosingReport.js](src/hooks/useClosingReport.js) | Memuat, menyimpan otomatis, mengirim, dan mengganti tanggal laporan. |
| [usePicReport.js](src/hooks/usePicReport.js) | Dipakai halaman dan komponen untuk membaca laporan dari `PicLayout`. |
| [ReportStep.jsx](src/features/pic/components/ReportStep.jsx), [StepFooter.jsx](src/features/pic/components/StepFooter.jsx), [ReportNotices.jsx](src/features/pic/components/ReportNotices.jsx) | Kerangka tiap langkah: judul, keadaan memuat dan gagal, pemberitahuan, tombol lanjut. |
| [closingService.js](src/services/closingService.js) | Memilih mode lokal atau database. |
| [closingData.js](src/data/closingData.js), [reportSteps.js](src/data/reportSteps.js) | Bentuk laporan kosong, pilihan di form, dan daftar langkah. |
| [closingCalculations.js](src/utils/closingCalculations.js), [reportDate.js](src/utils/reportDate.js) | Rumus stok dan total, serta tanggal operasional. |

## Mode lokal dan mode database

Selama tabel laporan belum dibuat di Neon, aplikasi berjalan di **mode lokal**. Isian PIC disimpan di `localStorage` browser itu saja, dengan key `sj_laporan_harian:<id user>:<id cabang>:<YYYY-MM-DD>`, dan Daftar Laporan Admin memakai data contoh.

Cara pindah ke **mode database**:

1. Jalankan [008_daily_reports.sql](../backend/migrations/008_daily_reports.sql) di Neon SQL Editor. Isinya hanya menambah tabel `daily_reports`.
2. Isi `frontend/.env.local`, lalu jalankan ulang `npm run dev`. Di Vercel, isi lewat Environment Variables lalu deploy ulang.

```dotenv
VITE_CLOSING_USE_MOCK=false
VITE_ADMIN_REPORTS_USE_MOCK=false
```

Nyalakan keduanya bersamaan. Kalau cuma yang pertama, laporan PIC masuk ke database tapi Admin masih melihat data contoh. `VITE_API_URL` hanya perlu diisi kalau backend lokal tidak berjalan di port 9000.

## Kontrak API

Dokumentasi lengkapnya ada di Swagger (`/api-docs`), bagian **Laporan Harian**.

| Operasi | Request |
| --- | --- |
| Muat laporan | `GET /api/v1/reports/closing?date=YYYY-MM-DD`. Ikut membawa `sisa_kemarin` dan `perlu_revisi`. |
| Simpan pertama kali | `POST /api/v1/reports/opening` dengan `{ tanggal, closing }`. |
| Simpan berikutnya | `PATCH /api/v1/reports/:id/closing` dengan `{ versi, closing }`. |
| Kirim | `POST /api/v1/reports/:id/submit` dengan `{ versi }`. Total dihitung server. |
| Minta revisi (Admin) | `PATCH /api/v1/admin/reports/:id/revision` dengan `{ catatan }`. |

Cabang selalu dibaca dari akun yang login. `versi` naik setiap kali laporan berubah. Kalau nomor yang dikirim tertinggal, server menjawab 409 dan PIC diminta memuat ulang, supaya isian dari dua HP tidak saling menimpa.

Isi `closing`:

| Field | Isi |
| --- | --- |
| `opening` | Jam buka dan petugas jaga. |
| `stocks` | Tiap bahan: satuan, stok awal, catatan, stok akhir, dan alasan selisih. |
| `stockDeliveries`, `noDeliveryToday` | Kiriman yang datang, atau tanda bahwa hari itu tidak ada kiriman. |
| `orders` | Pesanan langsung: pelanggan, jenis, jumlah per produk, metode bayar, dan total. |
| `deliveries` | Jumlah pesanan dan penjualan per aplikasi ojol. `fee: null` berarti potongannya belum diatur Admin. |
| `expenses` | Keterangan dan nominal pengeluaran. |

Input yang belum diisi dikirim sebagai string kosong.

## Yang belum ada

- Foto nota kiriman dan pengeluaran, karena tempat penyimpanan file belum dipilih.
- Potongan ojol dari pengaturan Admin, jadi pemasukan bersih ojol belum bisa dihitung.
- Pemakaian beras, karena ukuran satu porsi nasi dalam kilogram belum disepakati.
- Halaman Riwayat Laporan, dan isi laporan lengkap di detail Admin (sekarang masih ringkasan).
- Pemberitahuan WhatsApp saat Admin meminta revisi. Sekarang catatannya tampil saat PIC membuka halaman laporan.

## Pengecekan sebelum commit

```bash
npm test
npm run lint
npm run build
```

[pic-flow.test.jsx](tests/pic-flow.test.jsx) menjalankan alur PIC di mode lokal, [pic-api.test.jsx](tests/pic-api.test.jsx) dan [admin-reports.test.jsx](tests/admin-reports.test.jsx) di mode database. Aturan servernya dites lewat `npm test` di folder `backend`.
