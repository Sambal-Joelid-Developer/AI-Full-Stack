# Panduan PIC Closing Sambal Joelid

Closing adalah langkah ketiga laporan harian PIC Cabang. Halaman ini mencatat pesanan, stok akhir, pemasukan, dan pengeluaran. **Simpan Draft** menyimpan data sementara. Tombol **Lanjut ke Kirim Laporan** menunggu route pengiriman dan validasi laporan.

## Menjalankan halaman

Gunakan Node.js minimal `22.22.0`. Dari folder `frontend`, jalankan:

```bash
npm ci
npm run dev
```

`ClosingPage` diekspor dari [pages/index.jsx](src/features/pic/pages/index.jsx). Router utama masih memakai placeholder PIC. Untuk menguji mock tanpa backend, tambahkan route khusus pengembangan berikut **sementara** pada daftar route lokal. Akses `/pic/preview-closing`, lalu hapus perubahan router setelah pengujian.

```jsx
import { ClosingPage } from "../features/pic/pages";

const previewRoutes = import.meta.env.DEV
  ? [{ path: "/pic/preview-closing", element: <ClosingPage /> }]
  : [];
```

Sebarkan `...previewRoutes` ke daftar route pada `createBrowserRouter`. Saat route resmi ditetapkan tim, pasang `ClosingPage` di dalam `ProtectedRoute` dengan `allowedRoles={["pic_cabang"]}`.

## Struktur kode

| File | Tanggung jawab |
| --- | --- |
| [ClosingPage.jsx](src/features/pic/pages/ClosingPage.jsx) | Merangkai layout, keadaan loading/error, empat bagian laporan, dan tombol simpan. |
| [ClosingBanner.jsx](src/features/pic/components/ClosingBanner.jsx), [PicLayout.jsx](src/features/pic/components/PicLayout.jsx) | Status draft, navigasi antarbagian, dan identitas PIC. |
| [ClosingSections.jsx](src/features/pic/components/ClosingSections.jsx) | Titik impor untuk `OrdersSection`, `StockSection`, `IncomeSection`, dan `ExpenseSection`. Masing-masing mempunyai file sendiri. |
| [OrderEditor.jsx](src/features/pic/components/OrderEditor.jsx), [ClosingFields.jsx](src/features/pic/components/ClosingFields.jsx) | Form tambah/edit pesanan dan komponen input yang dipakai ulang. |
| [useClosingReport.js](src/features/pic/hooks/useClosingReport.js) | Memuat laporan, mencoba ulang, mengelola edit, dan menyimpan draft. |
| [closingService.js](src/features/pic/services/closingService.js) | Memilih mock atau REST API dan memeriksa struktur data yang diterima. |
| [closingData.js](src/features/pic/data/closingData.js), [closingCalculations.js](src/features/pic/utils/closingCalculations.js) | Data awal, perhitungan stok dan pemasukan, serta format angka. |
| [closingContext.js](src/features/pic/utils/closingContext.js), [ClosingPage.css](src/features/pic/pages/ClosingPage.css) | Identitas PIC dari sesi, tanggal operasional WIB, key draft, dan styling halaman. |

## Mode mock dan REST API

Mode mock aktif secara default. Perubahan disimpan otomatis di `sessionStorage` pada tab yang sama dengan key `sj_closing_draft:<id atau nama PIC>:<id cabang>:<YYYY-MM-DD>`. Refresh pada tab yang sama memuat draft tersebut. Pada mode REST, draft dikirim saat PIC menekan **Simpan Draft**.

Setelah kontrak API tersedia, gunakan konfigurasi lokal berikut. `VITE_API_URL` adalah alamat publik API Express.

```dotenv
VITE_CLOSING_USE_MOCK=false
VITE_API_URL=http://localhost:5000/api/v1
```

| Operasi | Kontrak sementara yang dipakai frontend |
| --- | --- |
| Muat laporan | `GET /api/v1/reports/closing?date=YYYY-MM-DD`. Respons `{ data: { id_report, closing } }`. Tanggal mengikuti Asia/Jakarta. Laporan harian perlu tersedia sebelum draft bisa disimpan. |
| Simpan draft | `PATCH /api/v1/reports/:id/closing`. Body `{ closing }`. Respons sukses `2xx` menandai salinan yang dikirim sebagai tersimpan. |
| Autentikasi | Kedua request memakai `Authorization: Bearer <token>` dari sesi login proyek. Backend memvalidasi token, role `pic_cabang`, dan kepemilikan laporan berdasarkan cabang. |

Objek `closing` selalu memuat empat array, termasuk saat isinya kosong.

| Field | Isi |
| --- | --- |
| `orders` | ID, nama pelanggan, sumber dan jenis pesanan, jumlah per produk, metode pembayaran, dan nominal Rupiah. |
| `stocks` | ID bahan, satuan, stok awal, kiriman masuk, hasil hitung fisik, dan alasan selisih. |
| `deliveries` | Data penjualan ojol, jumlah pesanan, dan persentase potongan. `fee: null` menandakan potongan belum tersedia. |
| `expenses` | ID baris, keterangan pengeluaran, dan nominal Rupiah. |

Gunakan [closingData.js](src/features/pic/data/closingData.js) sebagai contoh bentuk setiap baris. Input yang belum diisi dapat masuk sebagai string kosong di draft. Sepakati cara backend menormalisasi nilai kosong dan menetapkan ID permanen sebelum menyimpan ke PostgreSQL.

## Handoff integrasi

- Ambil stok awal dari Buka Toko, stok masuk dari Kiriman, dan potongan ojol dari pengaturan Admin. Sepakati faktor konversi porsi nasi ke kilogram agar pemakaian beras bisa dihitung.
- Validasi ulang data dan hitung ulang total di backend saat laporan dikirim. Sepakati kapan alasan selisih diwajibkan dan bagaimana status laporan berubah setelah pengiriman.
- Hubungkan route pengiriman bersama pemilik fitur. Uji satu alur lengkap dari draft PIC sampai laporan muncul di Daftar Laporan Admin.

## Pengecekan sebelum push

```bash
npx eslint src/features/pic
npm run build
```

Buka preview dan uji tambah/edit pesanan manual, hitungan stok, pemasukan, tambah/hapus pengeluaran, reload draft, dan tombol coba lagi setelah gagal memuat. Pastikan tombol kirim tetap sesuai status integrasi. Build utama perlu diuji bersama preview selama `ClosingPage` belum dipakai router utama agar modul Closing benar-benar ikut dikompilasi.
