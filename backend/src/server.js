require('dotenv').config();
const app = require('./app');
const pool = require('./config/db');

const PORT = process.env.PORT || 3000;

const startServer = async () => {
  try {
    const result = await pool.query('SELECT NOW()');
    console.log('Database Connected:', result.rows[0].now);
  } catch (err) {
    console.error('Failed to Connect Database:', err);
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer();