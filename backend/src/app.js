import express from 'express';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import routes from './routes/index.js';
import swaggerDocument from './docs/swagger.js';

const app = express();

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json());

// Dokumentasi API (Swagger UI)
app.get('/api-docs.json', (_req, res) => res.json(swaggerDocument));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument, {
  customSiteTitle: 'Sambal Joelid API Docs',
}));

// Mount seluruh endpoint di /api/v1
app.use('/api/v1', routes);

export default app;