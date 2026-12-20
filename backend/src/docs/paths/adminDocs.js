import {
  adminForbidden, fail, jsonBody, security, serverError, success, unauthorized,
} from '../responses.js';

const invalid = fail('Isian tidak lolos validasi Joi.', 'Nama cabang minimal 3 karakter.');
const branchNotFound = fail('Cabang tidak ada.', 'Cabang tidak ditemukan.');
const picNotFound = fail('Bukan akun PIC, atau akunnya tidak ada.', 'Akun PIC tidak ditemukan.');

const query = (name, description, schema) => ({ name, in: 'query', description, schema });
const path = (name, schema = { type: 'string' }) => ({ name, in: 'path', required: true, schema });
const date = { type: 'string', format: 'date', example: '2026-12-15' };
const body = (properties, required = []) => ({
  required: true, ...jsonBody({ type: 'object', ...(required.length && { required }), properties }),
});

const operation = (tag, operationId, summary, { responses, ...rest }) => ({
  tags: [tag],
  summary,
  operationId,
  security,
  ...rest,
  responses: { ...responses, 401: unauthorized, 403: adminForbidden, 500: serverError },
});
const recap = (operationId, summary, rest) => operation('Dashboard & Rekap', operationId, summary, rest);
const account = (operationId, summary, rest) => operation('Cabang & Akun', operationId, summary, rest);

const recapQuery = [
  query('from', 'Tanggal awal. Bawaannya tanggal 1 bulan ini.', date),
  query('to', 'Tanggal akhir. Bawaannya hari ini, rentangnya maksimal 92 hari.', date),
  query('branchId', 'Kosongkan untuk semua cabang.', { type: 'string', example: 'cabang-cervino' }),
];
const totals = {
  type: 'object',
  properties: {
    sentReports: { type: 'integer', example: 1 },
    orders: { type: 'integer', description: 'Pesanan langsung + ojol.', example: 6 },
    ojolOrders: { type: 'integer', example: 4 },
    direct: { type: 'number', example: 125000 },
    ojol: { type: 'number', description: 'Sebelum potongan aplikasi.', example: 150000 },
    revenue: { type: 'number', example: 275000 },
    expenses: { type: 'number', example: 25000 },
    net: { type: 'number', example: 250000 },
  },
};

const branchFields = {
  nama_cabang: { type: 'string', minLength: 3, example: 'Tebet Timur' },
  alamat: { type: 'string', minLength: 5, example: 'Jl. Tebet Timur Raya' },
  maps_url: { type: 'string', nullable: true, example: 'https://maps.app.goo.gl/contoh' },
  gofood_url: {
    type: 'string', nullable: true, description: 'Harus diawali https://gofood.co.id/ atau https://gofood.link/. Kirim null untuk mengosongkan.',
    example: 'https://gofood.co.id/jakarta/restaurant/sambal-joelid-tebet-timur',
  },
  id_image: { type: 'string', format: 'uuid', nullable: true, description: 'ID dari POST /admin/images.' },
};
const branch = {
  type: 'object',
  properties: {
    id_store: { type: 'string', example: 'cabang-tebet-timur' },
    ...branchFields,
    image_url: { type: 'string', nullable: true, example: '/api/v1/images/7b0f1c3e-2a4d-4c8e-9f1a-5d6e7f8a9b0c' },
  },
};

const picFields = {
  nama_lengkap: { type: 'string', minLength: 3, example: 'Doni Pratama' },
  no_whatsapp: { type: 'string', pattern: '^08[0-9]{8,12}$', example: '081234567890' },
  id_store: { type: 'string', nullable: true, example: 'cabang-cervino' },
};
const status = { type: 'string', enum: ['active', 'inactive'] };
const email = { type: 'string', format: 'email', example: 'doni@example.com' };
const password = { type: 'string', format: 'password', minLength: 8 };
const pic = {
  type: 'object',
  properties: {
    id_user: { type: 'string', format: 'uuid' }, ...picFields, email, status, nama_cabang: { type: 'string', nullable: true },
  },
};
const picId = path('id_user', { type: 'string', format: 'uuid' });

const adminDocs = {
  '/admin/dashboard': {
    get: recap('showDashboard', 'Angka satu hari, tren 7 hari, dan status laporan tiap cabang', {
      description: 'Cuma laporan yang sudah terkirim yang dihitung.',
      parameters: [query('date', 'Bawaannya hari ini.', date)],
      responses: {
        200: success('Isi dashboard.', {
          type: 'object',
          properties: {
            date,
            total: totals,
            topExpense: { type: 'object', nullable: true, example: { name: 'Gas', amount: 25000 } },
            stockIssues: { type: 'array', items: { type: 'object' } },
            week: { type: 'array', items: { type: 'object', example: { date: '2026-12-15', revenue: 275000, sentReports: 1 } } },
            branches: { type: 'array', items: { type: 'object' } },
          },
        }),
        400: invalid,
      },
    }),
  },
  '/admin/recap': {
    get: recap('showRecap', 'Rekap uang dan stok per cabang', {
      parameters: recapQuery,
      responses: {
        200: success('Rekap.', {
          type: 'object',
          properties: {
            from: date, to: date, days: { type: 'integer' },
            unfinished: { type: 'integer', description: 'Laporan di rentang ini yang belum terkirim, jadi belum dihitung.' },
            rows: { type: 'array', items: totals },
            total: totals,
            stocks: { type: 'array', items: { type: 'object' } },
            daily: { type: 'array', items: totals },
          },
        }),
        400: invalid,
        404: branchNotFound,
      },
    }),
  },
  '/admin/recap/excel/monthly': {
    get: recap('downloadMonthlyRecap', 'Unduh Excel bulanan satu cabang', {
      description: 'Satu tab per tanggal, susunannya mengikuti buku catatan harian cabang: pesanan per pelanggan, stok tiap menu, lalu uang masuk dan keluar. ONLINE / LAIN adalah stok terpakai yang tidak tercatat di pesanan langsung. Laporan yang belum dikirim tidak dimasukkan.',
      parameters: [
        query('month', 'Wajib, contoh 2026-12.', { type: 'string', example: '2026-12' }),
        query('branchId', 'Wajib.', { type: 'string', example: 'cabang-cervino' }),
      ],
      responses: {
        200: {
          description: 'File .xlsx.',
          content: {
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': { schema: { type: 'string', format: 'binary' } },
          },
        },
        400: invalid,
        404: branchNotFound,
      },
    }),
  },
  '/admin/recap/excel': {
    get: recap('downloadRecap', 'Unduh rekap sebagai Excel', {
      description: 'Tiga sheet: Ringkasan, Harian, dan Stok. Angkanya dari hitungan yang sama dengan /admin/recap.',
      parameters: recapQuery,
      responses: {
        200: {
          description: 'File .xlsx.',
          content: {
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': { schema: { type: 'string', format: 'binary' } },
          },
        },
        400: invalid,
        404: branchNotFound,
      },
    }),
  },
  '/admin/forecast': {
    get: recap('showForecast', 'Prediksi kebutuhan stok 7 hari ke depan', {
      description:
        'Rata-rata pemakaian 28 hari terakhir dari laporan yang terkirim. Kalau isinya kurang dari 7 laporan, dipakai 28 laporan terakhir yang pernah dikirim (usesOldReports: true) dan date adalah sehari setelah laporan terakhir itu. ready bernilai false kalau semuanya kurang dari 7 laporan.',
      parameters: [query('branchId', 'Bawaannya cabang pertama.', { type: 'string', example: 'cabang-cervino' })],
      responses: { 200: success('Prediksi per bahan.', { type: 'object' }), 404: branchNotFound },
    }),
  },
  '/admin/forecast/model': {
    get: recap('showModelForecast', 'Perkiraan stok per menu beserta ringkasan AI', {
      description:
        'Semua panggilan AI lewat Express, browser tidak pernah memanggilnya langsung. Ringkasannya memakai AI_API_KEY, dan null kalau AI sedang tidak bisa dipakai. Angka per menu dari rata-rata laporan cabang itu, sama untuk semua cabang. Khusus Cervino bisa memakai model tim AI kalau AI_SERVICE_API_KEY diisi (usesModel: true). source bernilai reports untuk laporan website dan records untuk catatan harian dari tim Data Science. items kosong kalau laporannya belum cukup.',
      parameters: [query('branchId', 'Bawaannya cabang pertama.', { type: 'string', example: 'cabang-cervino' })],
      responses: {
        200: success('Prediksi per menu.', { type: 'object' }),
        404: branchNotFound,
      },
    }),
  },
  '/admin/branches': {
    get: account('showBranches', 'Daftar cabang beserta jumlah PIC aktif', {
      responses: { 200: success('Daftar cabang.', { type: 'array', items: branch }) },
    }),
    post: account('addBranch', 'Tambah cabang', {
      description: 'Cabang baru langsung tampil di website. Nama cabang yang dulu disembunyikan dibuka lagi beserta laporan lamanya.',
      requestBody: body(branchFields, ['nama_cabang', 'alamat']),
      responses: {
        201: success('Cabang dibuat.', branch, 'Cabang ditambahkan.'),
        400: invalid,
        409: fail('Nama cabang sudah ada.', 'Nama cabang ini sudah dipakai.'),
      },
    }),
  },
  '/admin/branches/{id_store}': {
    patch: account('editBranch', 'Ubah info cabang', {
      parameters: [path('id_store')],
      requestBody: body(branchFields),
      responses: { 200: success('Tersimpan.', branch, 'Info cabang tersimpan.'), 400: invalid, 404: branchNotFound },
    }),
    delete: account('deleteBranchById', 'Hapus cabang', {
      description: 'Cabang yang sudah punya laporan hanya disembunyikan (hidden: true) supaya laporannya tetap ada. Menu cabang ikut terhapus.',
      parameters: [path('id_store')],
      responses: {
        200: success('Dihapus atau disembunyikan.', {
          type: 'object', properties: { hidden: { type: 'boolean', example: true } },
        }, 'Cabang disembunyikan. Laporan lamanya tetap tersimpan.'),
        404: branchNotFound,
        409: fail('Cabang masih punya PIC.', 'Pindahkan atau hapus PIC cabang ini dulu.'),
      },
    }),
  },
  '/admin/pics': {
    get: account('showPics', 'Daftar akun PIC', {
      responses: { 200: success('Daftar akun.', { type: 'array', items: pic }) },
    }),
    post: account('addPic', 'Buat akun PIC', {
      requestBody: body({ ...picFields, email, password }, ['nama_lengkap', 'email', 'no_whatsapp', 'id_store', 'password']),
      responses: {
        201: success('Akun dibuat dan langsung bisa login.', pic, 'Akun PIC dibuat.'),
        400: invalid,
        404: branchNotFound,
        409: fail('Email sudah dipakai, atau cabang sudah punya PIC (satu cabang satu PIC).', 'Cabang ini sudah punya PIC. Ubah atau hapus PIC yang ada.'),
      },
    }),
  },
  '/admin/pics/{id_user}': {
    patch: account('editPic', 'Ubah data, cabang, atau status akun PIC', {
      description: 'Berlaku seketika, tanpa menunggu token PIC habis.',
      parameters: [picId],
      requestBody: body({ ...picFields, status }),
      responses: {
        200: success('Tersimpan.', pic, 'Akun PIC tersimpan.'),
        400: invalid,
        404: picNotFound,
        409: fail('Cabang tujuan sudah punya PIC.', 'Cabang ini sudah punya PIC. Ubah atau hapus PIC yang ada.'),
      },
    }),
    delete: account('deletePicAccount', 'Hapus akun PIC', {
      description: 'Laporan dan chat yang pernah diisi PIC ini tetap tersimpan.',
      parameters: [picId],
      responses: { 200: { description: 'Akun PIC dihapus.' }, 404: picNotFound },
    }),
  },
  '/admin/pics/{id_user}/password': {
    post: account('resetPicPassword', 'Ganti kata sandi PIC', {
      parameters: [picId],
      requestBody: body({ password }, ['password']),
      responses: { 200: { description: 'Kata sandi diganti.' }, 400: invalid, 404: picNotFound },
    }),
  },
};

export default adminDocs;
