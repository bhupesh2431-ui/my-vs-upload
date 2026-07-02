require('dotenv').config(); // load environment variables for DB connectivity check
const { Pool } = require('pg'); // import PostgreSQL client

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

(async () => {
  try {
    const client = await pool.connect();
    console.log('DB connected');
    const res = await client.query("SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_name IN ('users','dashboard_events')");
    console.log('tables:', res.rows.map((r) => r.table_name));
    await client.release();
  } catch (err) {
    console.error('DB error', err.message, err.code);
  } finally {
    await pool.end();
  }
})();