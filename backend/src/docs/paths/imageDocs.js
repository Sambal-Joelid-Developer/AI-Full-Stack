import {
  adminForbidden, fail, security, serverError, success, unauthorized,
} from '../responses.js';

const photoTypes = ['image/webp', 'image/jpeg', 'image/png'];
const binary = { type: 'string', format: 'binary' };

const imageDocs = {
  '/admin/images': {
    post: {
      tags: ['Foto'],
      summary: 'Unggah foto menu atau cabang',
      description: 'Kirim isi file mentah (bukan JSON). Jenis foto dibaca dari isinya, maksimal 300 KB. '
        + 'ID yang didapat dipakai di form menu atau cabang.',
      operationId: 'uploadImage',
      security,
      requestBody: { required: true, content: Object.fromEntries(photoTypes.map((type) => [type, { schema: binary }])) },
      responses: {
        201: success('Foto tersimpan.', {
          type: 'object',
          properties: {
            id_image: { type: 'string', format: 'uuid' },
            url: { type: 'string', example: '/api/v1/images/7b0f1c3e-2a4d-4c8e-9f1a-5d6e7f8a9b0c' },
          },
        }, 'Foto tersimpan.'),
        401: unauthorized,
        403: adminForbidden,
        413: fail('Foto lebih dari 300 KB.', 'Ukuran foto maksimal 300 KB.'),
        415: fail('Isi file bukan foto JPG, PNG, atau WebP.', 'File harus berupa foto JPG, PNG, atau WebP.'),
        500: serverError,
      },
    },
  },
  '/images/{id}': {
    get: {
      tags: ['Foto'],
      summary: 'Ambil foto',
      description: 'Publik. Foto tidak pernah berubah (ganti foto = ID baru), jadi disimpan cache selama setahun.',
      operationId: 'showImage',
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
      responses: {
        200: { description: 'Isi foto.', content: Object.fromEntries(photoTypes.map((type) => [type, { schema: binary }])) },
        404: fail('Foto tidak ada.', 'Foto tidak ditemukan.'),
      },
    },
  },
};

export default imageDocs;
