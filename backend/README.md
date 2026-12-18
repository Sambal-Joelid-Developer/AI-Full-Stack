# Sambal Joelid — Backend REST API

Layanan *backend* untuk sistem manajemen operasional 6 cabang dan pemesanan pelanggan **Sambal Joelid**. Dibangun menggunakan arsitektur MVC berlapis (*layered architecture*) dengan **Node.js**, **Express.js**, dan **Neon PostgreSQL**.

---

## Teknologi Utama

- **Runtime & Framework:** Node.js (ES Modules), Express.js
- **Database:** Neon PostgreSQL (`pg` connection pool dengan SSL)
- **Autentikasi & Keamanan:** JSON Web Token (`jsonwebtoken`), `bcryptjs`, CORS
- **Validasi Input:** `Joi`
- **Dokumentasi API:** OpenAPI 3.0 + `swagger-ui-express`

---

## Struktur Direktori

```text
backend/
├── migrations/
│   └── 001_init_stores_users.sql   # Skema tabel stores & users beserta data awal 6 cabang
├── src/
│   ├── config/
│   │   └── db.js                   # Konfigurasi koneksi Pool ke Neon PostgreSQL
│   ├── controllers/
│   │   ├── authController.js       # Handler HTTP untuk registrasi, login, dan profil user
│   │   └── storeController.js      # Handler HTTP untuk data daftar cabang
│   ├── docs/
│   │   ├── paths/
│   │   │   ├── authDocs.js         # Dokumentasi endpoint /auth/*
│   │   │   └── storeDocs.js        # Dokumentasi endpoint /stores
│   │   └── swagger.js              # Dokumen OpenAPI utama (info, schema, security)
│   ├── middlewares/
│   │   └── authMiddleware.js       # Verifikasi token JWT (verifyToken) & RBAC (authorizeRoles)
│   ├── models/
│   │   ├── storeModel.js           # Query SQL tabel stores
│   │   └── userModel.js            # Query SQL tabel users
│   ├── routes/
│   │   ├── apiRoutes.js            # Penggabung seluruh rute di bawah prefix /api/v1
│   │   ├── authRoutes.js           # Rute /api/v1/auth/*
│   │   └── storeRoutes.js          # Rute /api/v1/stores/*
│   ├── services/
│   │   └── authService.js          # Logika bisnis hashing password, verifikasi login, & JWT
│   ├── utils/
│   │   └── validators.js           # Skema validasi Joi & pemetaan redirect URL per role
│   ├── app.js                      # Inisialisasi Express, middleware global, & mounting routes
│   └── server.js                   # Entry point server & pengecekan koneksi database
├── .env.example                    # Template variabel environment (aman untuk Git)
├── .gitignore
└── package.json
```
--- 

## Konfigurasi Environment (.env)

Contoh isi `backend/.env`:
```env
PORT=5000
NODE_ENV=development
DATABASE_URL=postgresql://<user>:<password>@<endpoint-neon>.aws.neon.tech/neondb?sslmode=verify-full
JWT_SECRET=rahasia_sambal_joelid_2026
FRONTEND_URL=http://localhost:5173

```

--

Server siap digunakan jika terminal menampilkan:
```text
Neon PostgreSQL Connected: <timestamp>
Server running on port 5000
```
---

## Dokumentasi API (Swagger)

Setelah server berjalan, dokumentasi endpoint bisa dibuka di:

- Swagger UI: `http://localhost:5000/api-docs`
- OpenAPI JSON: `http://localhost:5000/api-docs.json` (bisa di-import ke Postman)

Endpoint yang butuh login (misalnya `GET /auth/me`) dicoba lewat tombol **Authorize**: login dulu di `POST /auth/login`, salin nilai `data.access_token`, lalu tempel di kolom Bearer token.

---

## Akun dan Peran

| Peran | Cara membuat akun |
| --- | --- |
| Customer | Daftar sendiri di halaman `/register` (`POST /auth/signup`). Field `role` dan `id_store` dari body diabaikan. |
| PIC Cabang | Dibuat Admin Pusat, tidak ada pendaftaran mandiri. |
| Admin Pusat | Dibuat developer lewat terminal, tidak ada endpoint-nya. |

Membuat akun admin (jalankan di folder `backend`, database mengikuti `DATABASE_URL` di `.env`):

```bash
npm run admin:create
```

Kalau emailnya sudah terdaftar sebagai admin, perintah yang sama dipakai untuk mengganti kata sandinya.

---

## Laporan Harian PIC

Memakai tabel `daily_reports` dari `migrations/008_daily_reports.sql`, yang sudah dijalankan di Neon pada 15 Desember 2026. Untuk database baru, jalankan semua file di `migrations` berurutan.

| Endpoint | Peran | Kegunaan |
| --- | --- | --- |
| `GET /reports/closing?date=YYYY-MM-DD` | PIC | Isi laporan cabang sendiri, sisa stok kemarin, dan laporan yang perlu direvisi. |
| `POST /reports/opening` | PIC | Membuat laporan saat isian pertama disimpan. |
| `PATCH /reports/:id_report/closing` | PIC | Menyimpan isi laporan. |
| `POST /reports/:id_report/submit` | PIC | Mengirim laporan. Server mengecek kelengkapan dan menghitung total. |
| `GET /admin/reports` | Admin | Daftar laporan semua cabang 90 hari terakhir. |
| `GET /admin/reports/:id_report` | Admin | Ringkasan dan isi satu laporan. |
| `PATCH /admin/reports/:id_report/revision` | Admin | Membuka kunci laporan supaya PIC bisa memperbaikinya. |

- Cabang PIC selalu dibaca dari akunnya di database, tidak pernah dari request. Laporan cabang lain dijawab 404.
- Laporan terkunci setelah dikirim dan baru terbuka lagi kalau Admin meminta revisi.
- `versi` mencegah isian dari dua perangkat saling menimpa. Kalau versinya tertinggal, API menjawab 409 dan halaman PIC meminta muat ulang.
- Hari operasional berganti jam 4 pagi WIB, karena Closing sering selesai lewat tengah malam.

---

## Halaman Admin

| Endpoint | Kegunaan |
| --- | --- |
| `GET /admin/dashboard?date=` | Angka satu hari, tren 7 hari, dan status laporan tiap cabang. |
| `GET /admin/recap?from=&to=&branchId=` | Rekap uang dan stok. Rentangnya maksimal 92 hari. |
| `GET /admin/recap/excel` | Rekap yang sama dalam bentuk Excel (Ringkasan, Harian, Stok). |
| `GET /admin/forecast?branchId=` | Prediksi stok 7 hari dari rata-rata pemakaian 28 hari. Butuh minimal 7 laporan. |
| `GET, POST /admin/branches` dan `PATCH /admin/branches/:id_store` | Daftar, tambah, dan ubah cabang. |
| `GET, POST /admin/pics` dan `PATCH /admin/pics/:id_user` | Daftar, buat, pindah cabang, dan nonaktifkan akun PIC. |
| `POST /admin/pics/:id_user/password` | Ganti kata sandi PIC. |

- Dashboard, Rekap, dan Excel memakai satu fungsi hitung, `sumReports` di `src/utils/recapSummary.js`.
- Yang dihitung cuma laporan berstatus terkirim. Laporan yang sedang direvisi keluar dari hitungan sampai dikirim ulang.

---

## WhatsApp

Menu WhatsApp di halaman Admin memakai WhatsApp Cloud API dari Meta. Tabelnya ada di `migrations/009_whatsapp.sql`.

Selama env di bawah belum lengkap, inbox berjalan dalam mode simulasi: pesan masuk bisa dicoba dari halaman Admin dan tidak ada yang dikirim ke WhatsApp. Percakapan simulasi otomatis hilang dari daftar begitu nomornya tersambung.

| Env | Isi |
| --- | --- |
| `WA_PHONE_NUMBER_ID` | Phone number ID dari Meta App Dashboard, menu WhatsApp, API Setup. |
| `WA_ACCESS_TOKEN` | Token permanen dari System User dengan izin `whatsapp_business_messaging` dan `whatsapp_business_management`. |
| `WA_APP_SECRET` | App Secret aplikasi Meta. Dipakai memeriksa tanda tangan webhook. |
| `WA_VERIFY_TOKEN` | Kata acak buatan sendiri, diisi sama persis di pengaturan webhook Meta. |

Webhook di Meta diarahkan ke `https://<alamat-backend>/api/v1/whatsapp/webhook` dan berlangganan field `messages`.

- Pesan bebas cuma bisa dikirim sampai 24 jam setelah pesan terakhir pelanggan. Ini aturan WhatsApp.
- Nomor yang masih dipakai di aplikasi WhatsApp tidak bisa didaftarkan sebelum akunnya dihapus dari aplikasi itu.

---

## Menjalankan Tes

```bash
npm test
```

Tes memakai Postgres sementara di memori (PGlite) dengan skema dari folder `migrations`, jadi tidak menyentuh database Neon.

---

## Deploy ke Vercel

Backend dan frontend dipasang sebagai dua proyek Vercel dari repo yang sama. Urutannya backend dulu, karena alamatnya dipakai saat frontend di-build.

| Proyek | Root Directory | Environment Variables |
| --- | --- | --- |
| Backend | `backend` | `DATABASE_URL`, `JWT_SECRET`, `FRONTEND_URL`, dan env `WA_*` kalau nomor WhatsApp sudah ada |
| Frontend | `frontend` | `VITE_API_URL` |

- `FRONTEND_URL` diisi alamat frontend, contoh `https://nama-frontend.vercel.app`. Kalau frontend punya lebih dari satu alamat (misalnya domain vercel.app dan domain sendiri), tulis semuanya dipisah koma. Kalau salah, browser menolak semua panggilan API (CORS).
- `VITE_API_URL` diisi alamat backend lengkap dengan `/api/v1`, contoh `https://nama-backend.vercel.app/api/v1`. Nilainya ikut tertanam saat build, jadi frontend harus di-deploy ulang kalau diganti.
- `DATABASE_URL` memakai alamat Neon yang ada `-pooler`-nya.
- Fungsi backend ditaruh di Singapura (`sin1`) supaya dekat dengan database Neon.
- Migrasi tidak jalan otomatis saat deploy.

Cek hasilnya di `/api-docs` dan `/api/v1/stores` pada alamat backend.

---

## Penambahan Fitur Baru
Saat menambahkan modul baru (misalnya Laporan Harian PIC, Rekapitulasi Dashboard Admin, atau Pemesanan Customer), ikuti alur layer berikut:

1. Model (src/models/): Buat query SQL terisolasi untuk tabel terkait.
2. Service (src/services/): Tambahkan logika bisnis dan kalkulasi.
3. Validator (src/utils/): Definisikan aturan validasi payload menggunakan Joi.
4. Controller (src/controllers/): Tangani request/response HTTP dan kode status error.
5. Route (src/routes/): Daftarkan endpoint baru dan sambungkan ke src/routes/apiRoutes.js.
6. Docs (src/docs/paths/): Tulis dokumentasi endpoint baru, lalu gabungkan ke `paths` di src/docs/swagger.js.