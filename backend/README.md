# Sambal Joelid — Backend REST API

Layanan *backend* untuk sistem manajemen operasional 6 cabang dan pemesanan pelanggan **Sambal Joelid**. Dibangun menggunakan arsitektur MVC berlapis (*layered architecture*) dengan **Node.js**, **Express.js**, dan **Neon PostgreSQL**.

---

## Teknologi Utama

- **Runtime & Framework:** Node.js (ES Modules), Express.js
- **Database:** Neon PostgreSQL (`pg` connection pool dengan SSL)
- **Autentikasi & Keamanan:** JSON Web Token (`jsonwebtoken`), `bcryptjs`, CORS
- **Validasi Input:** `Joi`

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
│   ├── middlewares/
│   │   └── authMiddleware.js       # Verifikasi token JWT (verifyToken) & RBAC (authorizeRoles)
│   ├── models/
│   │   ├── storeModel.js           # Query SQL tabel stores
│   │   └── userModel.js            # Query SQL tabel users
│   ├── routes/
│   │   ├── index.js                # Penggabung seluruh rute di bawah prefix /api/v1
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
DATABASE_URL=postgresql://<user>:<password>@<endpoint-neon>.aws.neon.tech/neondb?sslmode=require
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

## Penambahan Fitur Baru
Saat menambahkan modul baru (misalnya Laporan Harian PIC, Rekapitulasi Dashboard Admin, atau Pemesanan Customer), ikuti alur layer berikut:

1. Model (src/models/): Buat query SQL terisolasi untuk tabel terkait.
2. Service (src/services/): Tambahkan logika bisnis dan kalkulasi.
3. Validator (src/utils/): Definisikan aturan validasi payload menggunakan Joi.
4. Controller (src/controllers/): Tangani request/response HTTP dan kode status error.
5. Route (src/routes/): Daftarkan endpoint baru dan sambungkan ke src/routes/index.js.