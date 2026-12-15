const jsonBody = (schema, extra = {}) => ({
  content: { 'application/json': { schema, ...extra } },
});

const success = (description, data, message) => ({
  description,
  ...jsonBody({
    type: 'object',
    properties: {
      status: { type: 'string', example: 'success' },
      ...(message && { message: { type: 'string', example: message } }),
      data,
    },
  }),
});

const fail = (description, message) => ({
  description,
  ...jsonBody({ $ref: '#/components/schemas/FailResponse' }, { example: { status: 'fail', message } }),
});

const invalid = fail('Data tidak lolos validasi Joi.', 'Stok awal tidak boleh kurang dari 0.');
const notFound = fail('Laporan tidak ada, atau milik cabang lain.', 'Laporan tidak ditemukan.');
const unauthorized = { $ref: '#/components/responses/Unauthorized' };
const serverError = {
  description: 'Kesalahan di server atau database.',
  ...jsonBody({ $ref: '#/components/schemas/ErrorResponse' }),
};

const picForbidden = fail(
  'Bukan akun PIC, akun tidak aktif, atau akun belum punya cabang.',
  'Akun ini belum terhubung ke cabang. Minta Admin Pusat mengaturnya.',
);
const adminForbidden = fail(
  'Bukan akun Admin Pusat, atau akun tidak aktif.',
  'You do not have permission to perform this action',
);
const conflict = fail(
  'Laporan sudah dikirim, atau baru diubah dari perangkat lain (versi tidak cocok).',
  'Laporan ini baru diubah dari perangkat lain. Muat ulang dulu supaya isiannya yang terbaru.',
);

const security = [{ bearerAuth: [] }];
const reportId = {
  name: 'id_report',
  in: 'path',
  required: true,
  schema: { type: 'string', format: 'uuid' },
};

const reportDocs = {
  '/reports/closing': {
    get: {
      tags: ['Laporan Harian'],
      summary: 'Laporan cabang sendiri untuk satu tanggal',
      operationId: 'getDailyReport',
      description:
        'Cabang selalu diambil dari akun yang login. Kalau laporannya belum dibuat, status-nya not_started '
        + 'dan closing bernilai null.',
      security,
      parameters: [{
        name: 'date',
        in: 'query',
        required: true,
        description: 'Tanggal operasional. Hari operasional berganti jam 4 pagi WIB.',
        schema: { type: 'string', format: 'date', example: '2026-12-15' },
      }],
      responses: {
        200: success('Isi laporan.', { $ref: '#/components/schemas/DailyReport' }),
        400: invalid,
        401: unauthorized,
        403: picForbidden,
        500: serverError,
      },
    },
  },
  '/reports/opening': {
    post: {
      tags: ['Laporan Harian'],
      summary: 'Buat laporan untuk satu tanggal',
      operationId: 'createDailyReport',
      description:
        'Dipanggil saat isian pertama disimpan. Isian boleh belum lengkap (string kosong). '
        + 'Tanggal paling lama 30 hari ke belakang.',
      security,
      requestBody: {
        required: true,
        ...jsonBody({
          type: 'object',
          required: ['tanggal', 'closing'],
          properties: {
            tanggal: { type: 'string', format: 'date', example: '2026-12-15' },
            closing: { $ref: '#/components/schemas/ReportContent' },
          },
        }),
      },
      responses: {
        201: success('Laporan dibuat.', { $ref: '#/components/schemas/ReportStatus' }, 'Laporan tersimpan.'),
        400: invalid,
        401: unauthorized,
        403: picForbidden,
        409: fail(
          'Cabang ini sudah punya laporan di tanggal yang sama.',
          'Laporan tanggal ini sudah dibuat dari perangkat lain. Muat ulang dulu halamannya.',
        ),
        500: serverError,
      },
    },
  },
  '/reports/{id_report}/closing': {
    patch: {
      tags: ['Laporan Harian'],
      summary: 'Simpan isi laporan',
      operationId: 'saveDailyReport',
      description:
        'Isi laporan diganti seluruhnya. versi harus sama dengan yang terakhir diterima, '
        + 'supaya isian dari dua perangkat tidak saling menimpa.',
      security,
      parameters: [reportId],
      requestBody: {
        required: true,
        ...jsonBody({
          type: 'object',
          required: ['versi', 'closing'],
          properties: {
            versi: { type: 'integer', minimum: 1, example: 1 },
            closing: { $ref: '#/components/schemas/ReportContent' },
          },
        }),
      },
      responses: {
        200: success('Isi tersimpan dan versi naik satu.', { $ref: '#/components/schemas/ReportStatus' }, 'Laporan tersimpan.'),
        400: invalid,
        401: unauthorized,
        403: picForbidden,
        404: notFound,
        409: conflict,
        500: serverError,
      },
    },
  },
  '/reports/{id_report}/submit': {
    post: {
      tags: ['Laporan Harian'],
      summary: 'Kirim laporan ke Admin Pusat',
      operationId: 'submitDailyReport',
      description:
        'Kelengkapan dicek ulang dan total dihitung server. Setelah terkirim, laporan terkunci '
        + 'sampai Admin Pusat meminta revisi.',
      security,
      parameters: [reportId],
      requestBody: {
        required: true,
        ...jsonBody({
          type: 'object',
          required: ['versi'],
          properties: { versi: { type: 'integer', minimum: 1, example: 2 } },
        }),
      },
      responses: {
        200: success('Laporan terkirim.', { $ref: '#/components/schemas/ReportStatus' }, 'Laporan terkirim ke Admin Pusat.'),
        400: invalid,
        401: unauthorized,
        403: picForbidden,
        404: notFound,
        409: conflict,
        422: {
          description: 'Laporan belum lengkap. errors berisi daftar yang masih kurang.',
          ...jsonBody(
            {
              type: 'object',
              properties: {
                status: { type: 'string' },
                message: { type: 'string' },
                errors: { type: 'array', items: { type: 'string' } },
              },
            },
            {
              example: {
                status: 'fail',
                message: 'Laporan belum lengkap. Stok akhir Beras belum diisi.',
                errors: ['Stok akhir Beras belum diisi.'],
              },
            },
          ),
        },
        500: serverError,
      },
    },
  },
  '/admin/reports': {
    get: {
      tags: ['Laporan Harian'],
      summary: 'Daftar laporan semua cabang (Admin Pusat)',
      operationId: 'listAdminReports',
      description:
        'Laporan 90 hari terakhir. Cabang yang belum membuat laporan hari ini ikut muncul dengan status not_started.',
      security,
      responses: {
        200: success('Daftar cabang dan laporannya.', {
          type: 'object',
          properties: {
            branches: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string', example: 'cabang-cervino' },
                  name: { type: 'string', example: 'Cervino' },
                },
              },
            },
            reports: { type: 'array', items: { $ref: '#/components/schemas/AdminReport' } },
          },
        }),
        401: unauthorized,
        403: adminForbidden,
        500: serverError,
      },
    },
  },
  '/admin/reports/{id_report}': {
    get: {
      tags: ['Laporan Harian'],
      summary: 'Satu laporan (Admin Pusat)',
      operationId: 'getAdminReport',
      security,
      parameters: [reportId],
      responses: {
        200: success('Ringkasan laporan.', { $ref: '#/components/schemas/AdminReport' }),
        401: unauthorized,
        403: adminForbidden,
        404: notFound,
        500: serverError,
      },
    },
  },
  '/admin/reports/{id_report}/revision': {
    patch: {
      tags: ['Laporan Harian'],
      summary: 'Minta PIC memperbaiki laporan (Admin Pusat)',
      operationId: 'requestReportRevision',
      description: 'Membuka kunci laporan yang sudah terkirim. Catatannya tampil di halaman PIC.',
      security,
      parameters: [reportId],
      requestBody: {
        required: true,
        ...jsonBody({
          type: 'object',
          required: ['catatan'],
          properties: { catatan: { type: 'string', maxLength: 500, example: 'Nota gas belum cocok dengan pengeluaran.' } },
        }),
      },
      responses: {
        200: success('Laporan dibuka untuk diperbaiki.', { $ref: '#/components/schemas/AdminReport' }, 'Permintaan revisi terkirim ke PIC.'),
        400: fail('Catatan kosong atau terlalu panjang.', 'Catatan revisi wajib diisi.'),
        401: unauthorized,
        403: adminForbidden,
        404: notFound,
        409: fail('Laporannya belum terkirim.', 'Revisi cuma bisa diminta untuk laporan yang sudah terkirim.'),
        500: serverError,
      },
    },
  },
};

export default reportDocs;
