import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import routes from './routes/apiRoutes.js';
import whatsappRoutes from './routes/whatsappRoutes.js';
import swaggerDocument from './docs/swagger.js';

const app = express();

// FRONTEND_URL boleh berisi lebih dari satu alamat, dipisah koma (misalnya domain vercel.app dan domain sendiri).
// Garis miring di akhir dibuang karena header Origin dari browser tidak pernah memakainya.
const frontendUrls = (process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map((url) => url.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(cors({
  origin: frontendUrls,
  credentials: true,
}));
// Dipasang sebelum express.json karena tanda tangan Meta dan WAHA dihitung dari kiriman aslinya.
app.use('/api/v1/whatsapp', whatsappRoutes);
app.use(express.json());

// Dokumentasi API (Swagger UI)
app.get('/api-docs.json', (_req, res) => res.json(swaggerDocument));
// Vercel cuma membawa berkas yang ditunjuk di kode, jadi folder tampilan Swagger disebut langsung.
const swaggerAssets = fileURLToPath(new URL('../node_modules/swagger-ui-dist/', import.meta.url));
app.use('/api-docs', express.static(swaggerAssets, { index: false }));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument, {
  customSiteTitle: 'Sambal Joelid API Docs',
}));

// Mount seluruh endpoint di /api/v1
app.use('/api/v1', routes);

// Penangkap error terakhir. Error dari Express sendiri (JSON rusak, kiriman terlalu besar) punya err.type.
app.use((err, _req, res, _next) => {
  const statusCode = err.statusCode ?? 500;
  if (statusCode >= 500) {
    console.error(err);
    return res.status(500).json({ status: 'error', message: 'Terjadi kesalahan pada server.' });
  }

  return res.status(statusCode).json({
    status: 'fail',
    message: err.type ? 'Data yang dikirim tidak bisa dibaca.' : err.message,
    errors: err.errors,
  });
});

export default app;