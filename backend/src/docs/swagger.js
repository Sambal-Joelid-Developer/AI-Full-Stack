import authDocs from './paths/authDocs.js';
import storeDocs from './paths/storeDocs.js';
import menuDocs from './paths/menuDocs.js';
import reportDocs from './paths/reportDocs.js';
import adminDocs from './paths/adminDocs.js';
import whatsappDocs from './paths/whatsappDocs.js';
import imageDocs from './paths/imageDocs.js';

const swaggerDocument = {
  openapi: '3.0.3',
  info: {
    title: 'Sambal Joelid API',
    version: '1.0.0',
    description:
      'REST API untuk sistem operasional cabang dan pemesanan pelanggan Sambal Joelid. '
      + 'Endpoint yang butuh login memakai header `Authorization: Bearer <access_token>` dari response login.',
  },
  servers: [{ url: '/api/v1', description: 'Server yang sedang berjalan' }],
  tags: [
    { name: 'Auth', description: 'Daftar akun, login, dan profil pengguna' },
    { name: 'Stores', description: 'Data cabang Sambal Joelid' },
    { name: 'Menu', description: 'Menu dan harga per cabang Sambal Joelid' },
    { name: 'Laporan Harian', description: 'Laporan harian cabang dari PIC sampai Admin Pusat' },
    { name: 'Dashboard & Rekap', description: 'Angka gabungan semua cabang dan prediksi stok untuk Admin Pusat' },
    { name: 'Cabang & Akun', description: 'Cabang dan akun PIC, diatur Admin Pusat' },
    { name: 'WhatsApp', description: 'Inbox WhatsApp Admin Pusat dan webhook dari Meta atau WAHA' },
    { name: 'Foto', description: 'Foto menu dan cabang yang diunggah Admin Pusat' },
  ],
  paths: {
    ...authDocs,
    ...storeDocs,
    ...menuDocs,
    ...reportDocs,
    ...adminDocs,
    ...whatsappDocs,
    ...imageDocs,
  },
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Isi dengan access_token dari POST /auth/login.',
      },
    },
    schemas: {
      MenuItem: {
        type: 'object',
        required: ['id', 'name', 'category', 'price', 'available', 'image_url'],
        properties: {
          id: { type: 'string', example: '1' },
          name: { type: 'string', example: 'Nasi Putih' },
          category: { type: 'string', example: 'Nasi' },
          price: { type: 'integer', minimum: 0, example: 5000, description: 'Harga di cabang itu.' },
          available: { type: 'boolean', example: true, description: 'false = sedang habis di cabang itu.' },
          image_url: { type: 'string', nullable: true, example: null, description: 'Alamat foto dari /images/{id}, atau null.' },
        },
      },
      Role: {
        type: 'string',
        enum: ['customer', 'pic_cabang', 'admin_pusat'],
      },
      RegisterRequest: {
        type: 'object',
        required: ['nama_lengkap', 'email', 'no_whatsapp', 'password', 'confirm_password'],
        properties: {
          nama_lengkap: { type: 'string', minLength: 3, maxLength: 120, example: 'Budi Santoso' },
          email: { type: 'string', format: 'email', example: 'budi@example.com' },
          no_whatsapp: {
            type: 'string',
            pattern: '^08[0-9]{8,12}$',
            description: 'Diawali 08, total 10-14 digit.',
            example: '081234567890',
          },
          password: { type: 'string', format: 'password', minLength: 8, example: 'rahasia123' },
          confirm_password: {
            type: 'string',
            format: 'password',
            description: 'Harus sama dengan password.',
            example: 'rahasia123',
          },
        },
      },
      LoginRequest: {
        type: 'object',
        required: ['email', 'password'],
        additionalProperties: false,
        properties: {
          email: { type: 'string', format: 'email', example: 'budi@example.com' },
          password: { type: 'string', format: 'password', example: 'rahasia123' },
          remember_me: {
            type: 'boolean',
            default: false,
            description: 'true = token berlaku 7 hari, false = 1 hari.',
          },
        },
      },
      NewUser: {
        type: 'object',
        properties: {
          id_user: { type: 'string', format: 'uuid', example: '7b0f1c3e-2a4d-4c8e-9f1a-5d6e7f8a9b0c' },
          nama_lengkap: { type: 'string', example: 'Budi Santoso' },
          email: { type: 'string', example: 'budi@example.com' },
          role: { $ref: '#/components/schemas/Role' },
          id_store: { type: 'string', nullable: true, example: 'cabang-tebet' },
          status: { type: 'string', example: 'active' },
          created_at: { type: 'string', format: 'date-time', example: '2026-12-09T13:20:00.000Z' },
        },
      },
      LoginData: {
        type: 'object',
        properties: {
          access_token: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
          id_user: { type: 'string', format: 'uuid', example: '7b0f1c3e-2a4d-4c8e-9f1a-5d6e7f8a9b0c' },
          nama_lengkap: { type: 'string', example: 'Budi Santoso' },
          role: { $ref: '#/components/schemas/Role' },
          id_store: { type: 'string', nullable: true, example: 'cabang-tebet' },
          nama_cabang: { type: 'string', nullable: true, example: 'Cabang Tebet (PSPT)' },
          redirect_url: {
            type: 'string',
            enum: ['/', '/pic/dashboard', '/admin/dashboard'],
            example: '/pic/dashboard',
          },
        },
      },
      UserProfile: {
        type: 'object',
        properties: {
          id_user: { type: 'string', format: 'uuid', example: '7b0f1c3e-2a4d-4c8e-9f1a-5d6e7f8a9b0c' },
          nama_lengkap: { type: 'string', example: 'Budi Santoso' },
          email: { type: 'string', example: 'budi@example.com' },
          no_whatsapp: { type: 'string', example: '081234567890' },
          role: { $ref: '#/components/schemas/Role' },
          status: { type: 'string', example: 'active' },
          id_store: { type: 'string', nullable: true, example: 'cabang-tebet' },
          nama_cabang: { type: 'string', nullable: true, example: 'Cabang Tebet (PSPT)' },
        },
      },
      ReportState: {
        type: 'string',
        enum: ['not_started', 'in_progress', 'submitted', 'needs_revision'],
        example: 'in_progress',
      },
      ReportStatus: {
        type: 'object',
        description: 'Keterangan laporan tanpa isinya.',
        properties: {
          id_report: { type: 'string', format: 'uuid', nullable: true },
          tanggal: { type: 'string', format: 'date', example: '2026-12-15' },
          status: { $ref: '#/components/schemas/ReportState' },
          versi: { type: 'integer', nullable: true, example: 2 },
          catatan_revisi: { type: 'string', nullable: true, example: null },
          updated_at: { type: 'string', format: 'date-time', nullable: true },
          submitted_at: { type: 'string', format: 'date-time', nullable: true, example: null },
        },
      },
      DailyReport: {
        allOf: [
          { $ref: '#/components/schemas/ReportStatus' },
          {
            type: 'object',
            properties: {
              closing: { allOf: [{ $ref: '#/components/schemas/ReportContent' }], nullable: true },
              sisa_kemarin: {
                type: 'object',
                description: 'Stok akhir per bahan dari laporan sehari sebelumnya.',
                additionalProperties: { type: 'number' },
                example: { lele: 48, beras: 7.5 },
              },
              perlu_revisi: {
                type: 'array',
                description: 'Laporan tanggal lain di cabang ini yang diminta diperbaiki Admin Pusat.',
                items: {
                  type: 'object',
                  properties: {
                    tanggal: { type: 'string', format: 'date', example: '2026-12-14' },
                    catatan: { type: 'string', example: 'Nota gas belum cocok dengan pengeluaran.' },
                  },
                },
              },
            },
          },
        ],
      },
      ReportContent: {
        type: 'object',
        description: 'Isi keempat langkah laporan PIC. Angka yang belum diisi dikirim sebagai string kosong.',
        example: {
          opening: { time: '10:00', staff: 'Budi' },
          stocks: [{
            id: 'lele', name: 'Lele', unit: 'ekor', initial: 50, note: '', actual: 64, reason: '1 ekor jatuh',
          }],
          stockDeliveries: [{
            id: 'kiriman-1', time: '11:00', materialId: 'lele', quantity: 20, source: 'Gudang pusat',
          }],
          noDeliveryToday: false,
          orders: [{
            id: 'pesanan-1', customer: 'Bima', type: 'Bungkus', lele: 5, ayam: 0, bandeng: 0, nasi: 5,
            payment: 'Tunai', amount: 75000,
          }],
          deliveries: [{ id: 'gofood', name: 'GoFood', orders: 4, sales: 150000, fee: null }],
          expenses: [{ id: 'biaya-1', description: 'Gas', amount: 25000 }],
        },
      },
      AdminReport: {
        type: 'object',
        properties: {
          id: { type: 'string', example: '7b0f1c3e-2a4d-4c8e-9f1a-5d6e7f8a9b0c' },
          date: { type: 'string', format: 'date', example: '2026-12-15' },
          branchId: { type: 'string', example: 'cabang-cervino' },
          branchName: { type: 'string', example: 'Cervino' },
          picName: { type: 'string', nullable: true, example: 'Sari' },
          status: { $ref: '#/components/schemas/ReportState' },
          orderCount: { type: 'integer', nullable: true, description: 'Pesanan langsung + ojol.', example: 72 },
          revenue: { type: 'number', nullable: true, description: 'Pemasukan langsung + ojol sebelum potongan.', example: 3195000 },
          expenses: { type: 'number', nullable: true, example: 97000 },
          submittedAt: { type: 'string', format: 'date-time', nullable: true },
          revisionNote: {
            type: 'string', nullable: true,
            description: 'Yang diminta admin untuk diperbaiki. Kosong lagi setelah PIC mengirim ulang.',
            example: 'Nota gas belum cocok dengan pengeluaran.',
          },
        },
      },
      Store: {
        type: 'object',
        properties: {
          id_store: { type: 'string', example: 'cabang-tebet' },
          nama_cabang: { type: 'string', example: 'PSPT' },
          alamat: { type: 'string', nullable: true },
          maps_url: { type: 'string', format: 'uri', nullable: true },
          maps_embed_url: {
            type: 'string', format: 'uri', nullable: true,
            description: 'URL Google Maps untuk menampilkan peta cabang di dalam halaman.',
          },
          gofood_url: { type: 'string', format: 'uri', nullable: true, description: 'Link toko cabang ini di GoFood.' },
          image_url: { type: 'string', nullable: true, description: 'Foto cabang, atau null kalau belum ada.' },
        },
      },
      FailResponse: {
        type: 'object',
        properties: {
          status: { type: 'string', example: 'fail' },
          message: { type: 'string' },
        },
      },
      ValidationFailResponse: {
        type: 'object',
        properties: {
          status: { type: 'string', example: 'fail' },
          message: { type: 'string', example: 'Format email tidak valid.' },
          errors: {
            type: 'object',
            additionalProperties: { type: 'string' },
            example: {
              email: 'Format email tidak valid.',
              password: 'Kata sandi minimal 8 karakter.',
            },
          },
        },
      },
      ErrorResponse: {
        type: 'object',
        properties: {
          status: { type: 'string', example: 'error' },
          message: { type: 'string', example: 'Terjadi kesalahan pada server.' },
        },
      },
    },
    responses: {
      Unauthorized: {
        description: 'Token tidak dikirim, salah format, tidak valid, atau sudah expired.',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/FailResponse' },
            examples: {
              tanpaToken: {
                summary: 'Header Authorization tidak ada',
                value: { status: 'fail', message: 'Authorization header missing or invalid' },
              },
              tokenSalah: {
                summary: 'Token tidak valid / expired',
                value: { status: 'fail', message: 'Invalid or expired token' },
              },
            },
          },
        },
      },
    },
  },
};

export default swaggerDocument;
