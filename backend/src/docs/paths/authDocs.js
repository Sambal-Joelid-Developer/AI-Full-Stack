const jsonBody = (schema, extra = {}) => ({
  content: { 'application/json': { schema, ...extra } },
});

const serverError = (message = 'Terjadi kesalahan pada server.') => ({
  description: 'Kesalahan di server atau database.',
  ...jsonBody(
    { $ref: '#/components/schemas/ErrorResponse' },
    { example: { status: 'error', message } },
  ),
});

// /auth/register adalah alias dari /auth/signup, isinya sama persis
const signupOperation = (operationId, summary) => ({
  tags: ['Auth'],
  summary,
  operationId,
  description:
    'Membuat akun baru. Email disimpan dalam huruf kecil dan password di-hash dengan bcrypt. '
    + 'Field di luar skema akan ditolak dengan status 400.',
  requestBody: {
    required: true,
    ...jsonBody(
      { $ref: '#/components/schemas/RegisterRequest' },
      {
        examples: {
          picCabang: {
            summary: 'Daftar sebagai PIC Cabang',
            value: {
              role: 'pic_cabang',
              nama_lengkap: 'Budi Santoso',
              email: 'budi@example.com',
              no_whatsapp: '081234567890',
              id_store: 'cabang-tebet',
              password: 'rahasia123',
              confirm_password: 'rahasia123',
            },
          },
          customer: {
            summary: 'Daftar sebagai Customer',
            value: {
              role: 'customer',
              nama_lengkap: 'Sinta Lestari',
              email: 'sinta@example.com',
              no_whatsapp: '085712345678',
              password: 'rahasia123',
              confirm_password: 'rahasia123',
            },
          },
        },
      },
    ),
  },
  responses: {
    201: {
      description: 'Akun berhasil dibuat.',
      ...jsonBody({
        type: 'object',
        properties: {
          status: { type: 'string', example: 'success' },
          message: { type: 'string', example: 'Pendaftaran berhasil! Silakan masuk menggunakan akun Anda.' },
          data: { $ref: '#/components/schemas/NewUser' },
        },
      }),
    },
    400: {
      description: 'Data tidak lolos validasi Joi. `message` berisi error pertama, `errors` berisi error per field.',
      ...jsonBody({ $ref: '#/components/schemas/ValidationFailResponse' }),
    },
    409: {
      description: 'Email sudah dipakai akun lain.',
      ...jsonBody(
        { $ref: '#/components/schemas/FailResponse' },
        { example: { status: 'fail', message: 'Email sudah terdaftar. Silakan gunakan email lain atau masuk.' } },
      ),
    },
    500: serverError(),
  },
});

const authDocs = {
  '/auth/signup': {
    post: signupOperation('signup', 'Daftar akun baru'),
  },
  '/auth/register': {
    post: signupOperation('register', 'Daftar akun baru (alias /auth/signup)'),
  },
  '/auth/login': {
    post: {
      tags: ['Auth'],
      summary: 'Login dan ambil access token',
      operationId: 'login',
      description:
        'Mengembalikan JWT berisi id_user, role, dan id_store. '
        + 'Frontend menyimpan token lalu redirect ke redirect_url sesuai role.',
      requestBody: {
        required: true,
        ...jsonBody(
          { $ref: '#/components/schemas/LoginRequest' },
          { example: { email: 'budi@example.com', password: 'rahasia123', remember_me: false } },
        ),
      },
      responses: {
        200: {
          description: 'Login berhasil.',
          ...jsonBody({
            type: 'object',
            properties: {
              status: { type: 'string', example: 'success' },
              message: { type: 'string', example: 'Selamat datang, Budi Santoso!' },
              data: { $ref: '#/components/schemas/LoginData' },
            },
          }),
        },
        400: {
          description: 'Email atau password kosong / format email salah.',
          ...jsonBody(
            { $ref: '#/components/schemas/FailResponse' },
            { example: { status: 'fail', message: 'Email wajib diisi.' } },
          ),
        },
        401: {
          description: 'Email tidak terdaftar atau password salah.',
          ...jsonBody(
            { $ref: '#/components/schemas/FailResponse' },
            { example: { status: 'fail', message: 'Email atau kata sandi salah.' } },
          ),
        },
        403: {
          description: 'Status akun bukan active.',
          ...jsonBody(
            { $ref: '#/components/schemas/FailResponse' },
            { example: { status: 'fail', message: 'Akun Anda belum aktif. Hubungi Admin Pusat.' } },
          ),
        },
        500: serverError(),
      },
    },
  },
  '/auth/me': {
    get: {
      tags: ['Auth'],
      summary: 'Profil pengguna yang sedang login',
      operationId: 'getMe',
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: 'Data profil dari token yang dikirim.',
          ...jsonBody({
            type: 'object',
            properties: {
              status: { type: 'string', example: 'success' },
              data: { $ref: '#/components/schemas/UserProfile' },
            },
          }),
        },
        401: { $ref: '#/components/responses/Unauthorized' },
        404: {
          description: 'User di dalam token sudah tidak ada di database.',
          ...jsonBody(
            { $ref: '#/components/schemas/FailResponse' },
            { example: { status: 'fail', message: 'Pengguna tidak ditemukan.' } },
          ),
        },
        500: serverError('Gagal memuat profil pengguna.'),
      },
    },
  },
};

export default authDocs;
