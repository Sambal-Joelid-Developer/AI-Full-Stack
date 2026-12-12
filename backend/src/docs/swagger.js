import authDocs from './paths/authDocs.js';
import storeDocs from './paths/storeDocs.js';
import menuDocs from './paths/menuDocs.js';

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
    { name: 'Menu', description: 'Katalog menu Sambal Joelid' },
  ],
  paths: {
    ...authDocs,
    ...storeDocs,
    ...menuDocs,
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
        required: ['id', 'name', 'category', 'price'],
        properties: {
          id: { type: 'string', example: '1' },
          name: { type: 'string', example: 'Nasi Putih' },
          category: { type: 'string', example: 'Nasi' },
          price: { type: 'integer', minimum: 0, example: 5000 },
        },
      },
      Role: {
        type: 'string',
        enum: ['customer', 'pic_cabang', 'admin_pusat'],
      },
      RegisterRequest: {
        type: 'object',
        required: ['role', 'nama_lengkap', 'email', 'no_whatsapp', 'password', 'confirm_password'],
        additionalProperties: false,
        properties: {
          role: { $ref: '#/components/schemas/Role' },
          nama_lengkap: { type: 'string', minLength: 3, maxLength: 120, example: 'Budi Santoso' },
          email: { type: 'string', format: 'email', example: 'budi@example.com' },
          no_whatsapp: {
            type: 'string',
            pattern: '^08[0-9]{8,12}$',
            description: 'Diawali 08, total 10-14 digit.',
            example: '081234567890',
          },
          id_store: {
            type: 'string',
            description: 'Wajib jika role pic_cabang dan harus terdaftar di GET /stores. Untuk role lain nilai ini dibuang.',
            example: 'cabang-tebet',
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
            enum: ['/menu', '/pic/laporan', '/admin/dashboard'],
            example: '/pic/laporan',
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
          id_store: { type: 'string', nullable: true, example: 'cabang-tebet' },
          nama_cabang: { type: 'string', nullable: true, example: 'Cabang Tebet (PSPT)' },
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
