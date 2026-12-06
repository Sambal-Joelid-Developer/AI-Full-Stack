import dotenv from 'dotenv';
import app from './app.js';
import pool from './config/db.js';

dotenv.config();

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    const result = await pool.query('SELECT NOW()');
    console.log('Neon PostgreSQL Connected:', result.rows[0].now);
  } catch (err) {
    console.error('Failed to Connect Neon PostgreSQL:', err);
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer();