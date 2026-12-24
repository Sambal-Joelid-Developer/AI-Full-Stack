# Sambal Joelid: Sistem Operasional Terpusat

Website untuk merapikan laporan harian 6 cabang Sambal Joelid. PIC cabang mengisi laporan stok, pemasukan, dan pengeluaran dari HP. Admin Pusat memantau semua cabang di satu dashboard. Pelanggan bisa melihat menu, mencari cabang, memesan lewat GoFood, dan bertanya lewat chatbot WhatsApp.

Dibuat oleh tim A26-CS050 untuk Capstone Program Asah 2026.

- Aplikasi: https://sambal-joelid.vercel.app/
- Dokumentasi API (Swagger): https://api-sambal-joelid.vercel.app/api-docs
- Layanan AI: https://hafourenai-sambal-joelid-ai.hf.space
- Dashboard analitik: https://sambal-joelid.streamlit.app/

## Fitur

| Pengguna    | Yang bisa dilakukan                                                                                                                                                                    |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pelanggan   | Melihat menu dan harga tiap cabang, mencari cabang beserta lokasinya di Google Maps, memesan lewat link GoFood cabang, dan bertanya lewat chatbot WhatsApp.                            |
| PIC Cabang  | Mengisi laporan harian dalam 4 langkah: Buka Toko, Kiriman, Closing, dan Kirim Laporan. Isian tersimpan otomatis.                                                                      |
| Admin Pusat | Memantau laporan semua cabang, meminta revisi, melihat rekap dan mengunduh Excel, melihat prediksi stok, mengelola menu, cabang, dan akun PIC, serta membalas chat WhatsApp pelanggan. |

## Panduan Pengguna

### PIC Cabang

**Akun**

Akun PIC dibuat oleh Admin Pusat. Minta email dan kata sandi ke Admin, lalu masuk di https://sambal-joelid.vercel.app/login. Kamu otomatis diarahkan ke halaman laporan cabangmu.

**Mengisi laporan harian**

Ikuti menu langkah di samping layar (di HP, buka lewat tombol menu):

| Langkah          | Kapan diisi             | Yang diisi                                                                                                                       |
| ---------------- | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| 1. Buka Toko     | Sebelum toko buka       | Jam buka, petugas jaga, dan stok awal hasil hitung fisik di freezer dan gudang.                                                  |
| 2. Kiriman       | Setiap ada bahan datang | Bahan yang datang dan jumlahnya. Boleh diisi berkali-kali. Kalau hari itu tidak ada kiriman, pilih "Hari ini tidak ada kiriman". |
| 3. Closing       | Saat toko tutup         | Pesanan langsung di cabang, penjualan ojol, pengeluaran, dan stok akhir. Pemakaian stok dihitung otomatis dari pesanan.          |
| 4. Kirim Laporan | Setelah closing         | Cek ringkasannya sekali lagi, lalu kirim. Laporan langsung masuk ke Admin Pusat.                                                 |

**Perlu diingat**

- Isian tersimpan sendiri sekitar satu detik setelah kamu berhenti mengetik. Tidak perlu menekan tombol simpan.
- Hari laporan berganti jam 4 pagi WIB, jadi closing yang selesai lewat tengah malam tetap masuk ke laporan hari itu.
- Kalau stok awal beda dengan sisa kemarin, isi catatannya. Kalau stok akhir beda dengan hitungan, isi alasannya.
- Laporan baru bisa dikirim kalau langkah 1 sampai 3 sudah lengkap. Aplikasi menunjukkan isian mana yang masih kurang.
- Setelah dikirim, laporan terkunci. Kalau Admin meminta revisi, laporan terbuka lagi dan catatan dari Admin muncul saat kamu membuka halaman laporan.
- Kalau muncul pesan bahwa laporan sudah diubah dari perangkat lain, muat ulang halaman supaya isian terbaru tampil.

### Admin Pusat

Masuk di https://sambal-joelid.vercel.app/login dengan akun Admin. Semua fitur ada di menu samping:

| Menu                   | Kegunaan                                                                                                                                                                                                                                                                     |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dashboard              | Ringkasan hari ini: laporan yang sudah masuk, pemasukan, pesanan, dan cabang yang belum mulai mengisi laporan.                                                                                                                                                               |
| Daftar Laporan         | Laporan tiap cabang per tanggal. Buka detailnya untuk mengecek angka. Kalau ada angka atau nota yang belum cocok, tekan **Minta revisi** dan tulis catatan untuk PIC.                                                                                                        |
| Rekap Laporan          | Total pemasukan, pengeluaran, dan stok dari laporan yang sudah dikirim, per rentang tanggal dan per cabang. Tekan tombol unduh untuk mendapatkan file Excel dengan angka yang sama. Ada juga Excel bulanan per cabang dengan satu tab per tanggal, susunannya mengikuti buku catatan harian cabang.                                                                                          |
| Prediksi & Rekomendasi | Tampilannya sama untuk semua cabang: ringkasan stok yang ditulis AI, perkiraan pemakaian per menu lengkap dengan tanggal dan asal datanya, grafik, dan rekomendasi kiriman besok dari rata-rata pemakaian 28 hari terakhir, muncul setelah ada minimal 7 laporan terkirim.                                                                                                                |
| Menu Cabang            | Mengatur menu, harga, dan menu yang habis di tiap cabang. Perubahan langsung tampil di website.                                                                                                                                                                              |
| Cabang & Akun          | Menambah dan mengubah cabang (nama, alamat, foto, link Google Maps, link GoFood), membuat akun PIC lewat **Tambah PIC**, menempatkan PIC di cabang, mengganti kata sandi, dan menonaktifkan akun. Satu cabang dipegang satu PIC. Kirim kata sandi ke PIC lewat chat pribadi. |
| WhatsApp               | Membaca dan membalas chat pelanggan. Chatbot AI menjawab pertanyaan umum seperti menu, harga, dan cabang. Kalau pelanggan komplain, menanyakan pesanannya, atau minta bicara dengan orang, chat dialihkan ke Admin.                                                          |

Akun Admin pertama dibuat oleh developer lewat `npm run admin:create` di folder `backend`. Akun Admin tidak bisa dibuat dari halaman daftar.

## Teknologi

- **Frontend:** React 19, Vite, Tailwind CSS 4, React Router, Axios, lucide-react, Three.js
- **Backend:** Node.js, Express 5, Joi, JWT, bcryptjs, ExcelJS, Swagger UI
- **Database:** Neon PostgreSQL
- **Chatbot WhatsApp:** WAHA atau WhatsApp Cloud API, dengan AI lewat API yang kompatibel dengan OpenAI (bawaannya Groq)
- **Prediksi stok dan ringkasan:** rata-rata 28 hari dengan ringkasan dari AI yang sama dengan chatbot. Bisa memakai model ensemble dan Gemini dari layanan tim AI (FastAPI di Hugging Face Spaces) kalau kuncinya diisi. Semuanya dipanggil lewat backend Express
- **Deploy:** Vercel (frontend dan backend di alamat terpisah) dan Neon

## Struktur Repo

```text
.
├── backend/      REST API Express (/api/v1), migrasi SQL, dan tes
├── frontend/     Website React + Vite
└── vercel.json   Pengaturan deploy frontend dan backend di Vercel
```

## Menjalankan Secara Lokal

Butuh Node.js 22.22 atau lebih baru dan database PostgreSQL (misalnya Neon).

**Backend**

```bash
cd backend
npm ci
cp .env.example .env    # isi minimal DATABASE_URL dan JWT_SECRET
```

Untuk database baru, jalankan semua file di `backend/migrations` secara berurutan. Setelah itu:

```bash
npm run admin:create    # membuat akun Admin Pusat pertama
npm run dev             # http://localhost:9000, Swagger di /api-docs
```

**Frontend**

```bash
cd frontend
npm ci
cp .env.example .env.local    # isi VITE_API_URL=http://localhost:9000/api/v1
npm run dev
```

Ringkasan AI di halaman Prediksi dan chatbot WhatsApp memakai `AI_API_KEY` yang sama. `AI_SERVICE_API_KEY` dari tim AI boleh dikosongkan. Kalau diisi, angka prediksi Cervino memakai model mereka, kalau tidak memakai rata-rata 28 hari. Semua kunci hanya disimpan di server dan tidak pernah dikirim ke browser.

Pengaturan chatbot WhatsApp (`WAHA_*`, `WA_*`, `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL`) dan `VITE_WHATSAPP_NUMBER` boleh dikosongkan. Penjelasan tiap variabel ada di file `.env.example` masing-masing.

## Pengujian

```bash
cd backend && npm test     # 156 tes, memakai PGlite di memori sehingga tidak menyentuh Neon
cd frontend && npm test    # 191 tes di 24 berkas
```

Hasil terakhir pada 20 Desember 2026: semua tes lulus.






## Keterbatasan Saat Ini

- Model tim AI hanya dilatih dengan data Cervino dan baru dipakai kalau `AI_SERVICE_API_KEY` diisi. Selain itu semua cabang memakai rata-rata 28 hari.
- Cabang yang belum mengirim 7 laporan dalam 28 hari terakhir memakai 28 laporan terakhirnya. Tanggalnya ditulis di halaman, jadi tidak disebut untuk besok.




#AKUN TESTING ADMIN
testingadmin@sambaljoelidcom
testingdmin2026


#AKUN TESTING PIC
