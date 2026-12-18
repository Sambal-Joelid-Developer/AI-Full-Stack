import {
  adminForbidden, fail, jsonBody, security, serverError, success, unauthorized,
} from '../responses.js';

const storeQuery = (required) => ({
  name: 'store', in: 'query', required,
  description: required ? 'ID cabang.' : 'ID cabang. Kosongkan untuk cabang pertama yang tampil di website.',
  schema: { type: 'string', example: 'cabang-tebet' },
});
const menuId = { name: 'id', in: 'path', required: true, schema: { type: 'string', example: '5' } };
const storeId = { name: 'id_store', in: 'path', required: true, schema: { type: 'string', example: 'cabang-rusun' } };
const item = { $ref: '#/components/schemas/MenuItem' };
const adminItem = {
  allOf: [item, { type: 'object', properties: { id_image: { type: 'string', format: 'uuid', nullable: true } } }],
};
const branchNotFound = fail('Cabang tidak ada atau tidak tampil di website.', 'Cabang tidak ditemukan.');
const menuNotFound = fail('Menu tidak ada.', 'Menu tidak ditemukan.');
const invalid = fail('Isian tidak lolos validasi.', 'Pilih minimal satu cabang yang menjual menu ini.');
const nameTaken = fail('Nama menu sudah dipakai (huruf besar/kecil dianggap sama).', 'Nama menu ini sudah ada.');
const body = (properties, required) => ({ required: true, ...jsonBody({ type: 'object', required, properties }) });
const name = { type: 'string', example: 'Pecel Ayam' };
const category = { type: 'string', enum: ['Nasi', 'Lauk', 'Sayur', 'Mie', 'Minuman'] };
const price = { type: 'integer', minimum: 0, example: 20000 };
const imageId = { type: 'string', format: 'uuid', nullable: true, description: 'ID dari POST /admin/images.' };

const admin = (operationId, summary, { responses, ...rest }) => ({
  tags: ['Menu'], summary, operationId, security, ...rest,
  responses: { ...responses, 401: unauthorized, 403: adminForbidden, 500: serverError },
});

export default {
  '/menu': {
    get: {
      tags: ['Menu'],
      summary: 'Menu dan harga satu cabang',
      operationId: 'listMenuItems',
      parameters: [storeQuery(false)],
      responses: {
        200: {
          description: 'Menu yang dijual cabang itu, harga dalam rupiah. `store` = cabang yang dipakai.',
          ...jsonBody({
            type: 'object',
            properties: {
              status: { type: 'string', example: 'success' },
              data: { type: 'array', items: item },
              store: { type: 'string', example: 'cabang-cervino' },
            },
          }),
        },
        404: branchNotFound,
        500: serverError,
      },
    },
  },
  '/admin/menu': {
    get: admin('showAdminMenu', 'Menu satu cabang untuk diatur', {
      parameters: [storeQuery(true)],
      responses: {
        200: success('`items` = dijual cabang ini, `others` = menu katalog yang belum dipasang di cabang ini.', {
          type: 'object',
          properties: { items: { type: 'array', items: adminItem }, others: { type: 'array', items: adminItem } },
        }),
        400: fail('?store= belum diisi.', 'Cabang wajib dikirim.'),
        404: branchNotFound,
      },
    }),
    post: admin('addMenuItem', 'Tambah menu dan pasang di beberapa cabang', {
      requestBody: body({
        name, category, id_image: imageId,
        stores: {
          type: 'array', minItems: 1,
          items: { type: 'object', required: ['id_store', 'price'], properties: { id_store: { type: 'string' }, price } },
        },
      }, ['name', 'category', 'stores']),
      responses: { 201: success('Menu dibuat.', adminItem, 'Menu ditambahkan.'), 400: invalid, 404: branchNotFound, 409: nameTaken },
    }),
  },
  '/admin/menu/copy': {
    post: admin('copyMenu', 'Salin menu satu cabang ke cabang lain', {
      description: 'Menu yang sudah ada di cabang tujuan tidak ditimpa harganya.',
      requestBody: body({ from: { type: 'string', example: 'cabang-tebet' }, to: { type: 'string', example: 'cabang-rusun' } }, ['from', 'to']),
      responses: {
        200: success('Jumlah menu yang ditambahkan.', { type: 'object', properties: { added: { type: 'integer' } } }, '33 menu disalin.'),
        400: fail('Cabang asal sama dengan tujuan.', 'Pilih cabang asal yang berbeda.'),
        404: branchNotFound,
      },
    }),
  },
  '/admin/menu/{id}': {
    patch: admin('editMenuItem', 'Ubah nama, kategori, atau foto menu (berlaku di semua cabang)', {
      parameters: [menuId],
      requestBody: body({ name, category, id_image: imageId }, []),
      responses: {
        200: success('Tersimpan.', adminItem, 'Menu tersimpan.'),
        400: fail('Isian salah, atau foto tidak ada.', 'Foto tidak ditemukan. Unggah ulang fotonya.'),
        404: menuNotFound,
        409: nameTaken,
      },
    }),
    delete: admin('deleteMenuItem', 'Hapus menu dari semua cabang', {
      parameters: [menuId],
      responses: { 200: { description: 'Menu dihapus dari semua cabang.' }, 404: menuNotFound },
    }),
  },
  '/admin/menu/{id}/stores/{id_store}': {
    put: admin('setMenuPrice', 'Pasang menu di cabang, atau ubah harga & status habis', {
      parameters: [menuId, storeId],
      requestBody: body({ price, available: { type: 'boolean' } }, ['price', 'available']),
      responses: { 200: success('Tersimpan.', item, 'Harga cabang tersimpan.'), 400: invalid, 404: menuNotFound },
    }),
    delete: admin('unlistMenuItem', 'Lepas menu dari satu cabang', {
      parameters: [menuId, storeId],
      responses: { 200: { description: 'Menu dilepas dari cabang ini.' }, 404: menuNotFound },
    }),
  },
};
