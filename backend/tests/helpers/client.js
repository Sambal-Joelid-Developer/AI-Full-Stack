import request from 'supertest';

// Kirim permintaan sebagai akun tertentu. Tanpa akun berarti belum login.
export const buatKlien = (app) => (method, path, akun, body) => {
  const req = request(app)[method](`/api/v1${path}`);
  if (akun) req.set('Authorization', akun.Authorization);
  return body ? req.send(body) : req;
};
