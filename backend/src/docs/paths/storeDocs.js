const storeDocs = {
  '/stores': {
    get: {
      tags: ['Stores'],
      summary: 'Daftar semua cabang',
      operationId: 'listStores',
      description: 'Tanpa login. Data diurutkan berdasarkan nama_cabang. Dipakai juga untuk pilihan cabang di form daftar PIC.',
      responses: {
        200: {
          description: 'Daftar cabang.',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  status: { type: 'string', example: 'success' },
                  data: {
                    type: 'array',
                    items: { $ref: '#/components/schemas/Store' },
                  },
                },
              },
            },
          },
        },
        500: {
          description: 'Gagal membaca data dari database.',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ErrorResponse' },
              example: { status: 'error', message: 'Gagal memuat daftar cabang.' },
            },
          },
        },
      },
    },
  },
};

export default storeDocs;
