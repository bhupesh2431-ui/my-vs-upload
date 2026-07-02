const dotenv = require('dotenv'); // load environment variables from .env
const { Pool } = require('pg'); // PostgreSQL client
const path = require('path'); // path utilities for filesystem paths
const sqlite3 = require('sqlite3'); // SQLite driver
const { open } = require('sqlite'); // SQLite helper wrapper

dotenv.config(); // initialize dotenv

const connectionString = process.env.DATABASE_URL; // Postgres connection string from env
const sqlitePath = path.join(__dirname, 'dashboard.db'); // local SQLite database file path
let adapter = 'postgres'; // default to postgres adapter
let pool; // will hold PostgreSQL pool if used
let sqliteDb; // will hold SQLite database instance if used

async function initSqlite() {
  sqliteDb = await open({ filename: sqlitePath, driver: sqlite3.Database }); // open SQLite file

  await sqliteDb.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `); // create users table if missing

  await sqliteDb.exec(`
    CREATE INDEX IF NOT EXISTS idx_users_lower_name ON users (LOWER(name));
  `); // add index for case-insensitive name search

  await sqliteDb.exec(`
    CREATE INDEX IF NOT EXISTS idx_users_lower_email ON users (LOWER(email));
  `); // add index for case-insensitive email search

  await sqliteDb.exec(`
    CREATE TABLE IF NOT EXISTS dashboard_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      active_users INTEGER,
      transactions INTEGER,
      avg_response_time INTEGER,
      status TEXT
    );
  `); // create dashboard events table if missing
}

async function initPostgres() {
  pool = new Pool({ connectionString }); // create Postgres connection pool

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    );
  `); // create users table in Postgres if missing

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_users_lower_name ON users (LOWER(name));
  `); // create lower(name) index

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_users_lower_email ON users (LOWER(email));
  `); // create lower(email) index

  await pool.query(`
    CREATE TABLE IF NOT EXISTS dashboard_events (
      id SERIAL PRIMARY KEY,
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
      active_users INTEGER,
      transactions INTEGER,
      avg_response_time INTEGER,
      status TEXT
    );
  `); // create dashboard events table in Postgres if missing
}

async function initDatabase() {
  if (connectionString) {
    try {
      await initPostgres(); // attempt Postgres initialization when URL exists
      console.log('Using PostgreSQL database'); // log Postgres usage
      return;
    } catch (error) {
      console.warn('PostgreSQL unavailable, falling back to SQLite:', error.message); // fallback message
      adapter = 'sqlite'; // switch adapter to sqlite
    }
  } else {
    adapter = 'sqlite'; // no connection string, use SQLite
  }

  await initSqlite(); // initialize SQLite database
  console.log('Using SQLite database fallback at', sqlitePath); // log fallback usage
}

const initPromise = initDatabase(); // run initialization once and reuse promise

async function query(text, params = []) {
  await initPromise; // wait for DB initialization

  if (adapter === 'postgres') {
    return pool.query(text, params); // run Postgres query
  }

  const normalized = text.trim().toUpperCase(); // normalize query text for SQLite handling
  if (normalized.startsWith('SELECT')) {
    const rows = await sqliteDb.all(text, params); // run a SELECT query in SQLite
    return { rows, rowCount: rows.length }; // return rows and count
  }

  const result = await sqliteDb.run(text, params); // run INSERT/UPDATE/DELETE in SQLite
  return { rows: result.lastID ? [{ id: result.lastID }] : [], rowCount: result.changes }; // normalize result
}

module.exports = {
  query, // exported query function
  adapter, // exported adapter identifier
  pool // exported pool for potential external use
};
