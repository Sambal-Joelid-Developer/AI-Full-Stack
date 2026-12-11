export default {
  '/menu': {
    get: {
      tags: ['Menu'],
      summary: 'Katalog menu semua cabang',
      operationId: 'listMenuItems',
      responses: {
        200: {
          description: 'Daftar menu dan harga dalam rupiah.',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  status: { type: 'string', example: 'success' },
                  data: {
                    type: 'array',
                    items: { $ref: '#/components/schemas/MenuItem' },
                  },
                },
              },
            },
          },
        },
        500: {
          description: 'Gagal membaca katalog menu.',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ErrorResponse' },
            },
          },
        },
      },
    },
  },
};
