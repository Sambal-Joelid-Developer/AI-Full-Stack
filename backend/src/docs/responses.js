export const jsonBody = (schema, extra = {}) => ({
  content: { 'application/json': { schema, ...extra } },
});

export const success = (description, data, message) => ({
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

export const fail = (description, message) => ({
  description,
  ...jsonBody({ $ref: '#/components/schemas/FailResponse' }, { example: { status: 'fail', message } }),
});

export const security = [{ bearerAuth: [] }];
export const unauthorized = { $ref: '#/components/responses/Unauthorized' };
export const serverError = {
  description: 'Kesalahan di server atau database.',
  ...jsonBody({ $ref: '#/components/schemas/ErrorResponse' }),
};
export const adminForbidden = fail(
  'Bukan akun Admin Pusat, atau akun tidak aktif.',
  'You do not have permission to perform this action',
);
