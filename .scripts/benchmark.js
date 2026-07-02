require('dotenv').config(); // load environment variables for benchmark
const { performance } = require('perf_hooks'); // import high-resolution timing API
const { Pool } = require('pg'); // import PostgreSQL client for direct DB benchmark

const apiUrl = process.env.BENCHMARK_API_URL || 'http://localhost:4100/api/users'; // API endpoint to benchmark
const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:password@localhost:5432/dashboarddb'; // DB connection string fallback
const pool = new Pool({ connectionString }); // create Postgres connection pool

async function measureApi() { // perform a single API request measurement
  const start = performance.now(); // start timer
  const res = await fetch(`${apiUrl}?page=1&limit=10`); // fetch sample API page
  const data = await res.json(); // parse response payload
  const end = performance.now(); // end timer
  return { status: res.status, duration: end - start, dataKeys: Object.keys(data) }; // return timing result
}

async function measureDb() { // perform a direct database query measurement
  const client = await pool.connect(); // get DB client from pool
  try {
    const start = performance.now(); // start timer
    const res = await client.query('SELECT id, name, email, created_at FROM users ORDER BY created_at DESC LIMIT 100'); // run sample query
    const end = performance.now(); // end timer
    return { rowCount: res.rowCount, duration: end - start }; // return query timing
  } finally {
    client.release(); // release client back to pool
  }
}

(async () => {
  try {
    console.log('Running benchmark...'); // log start
    const apiResults = []; // collect API results
    for (let i = 0; i < 5; i++) {
      apiResults.push(await measureApi()); // measure API repeatedly
    }
    const dbResults = []; // collect DB results
    for (let i = 0; i < 5; i++) {
      dbResults.push(await measureDb()); // measure DB repeatedly
    }

    const avgApi = apiResults.reduce((sum, r) => sum + r.duration, 0) / apiResults.length; // average API duration
    const avgDb = dbResults.reduce((sum, r) => sum + r.duration, 0) / dbResults.length; // average DB duration

    console.log('\nAPI benchmark results:'); // print summary header
    apiResults.forEach((result, index) => console.log(`  run ${index + 1}: ${result.duration.toFixed(2)} ms, status ${result.status}`)); // print each API run
    console.log(`  average: ${avgApi.toFixed(2)} ms`); // print API average

    console.log('\nDB benchmark results:'); // print DB summary header
    dbResults.forEach((result, index) => console.log(`  run ${index + 1}: ${result.duration.toFixed(2)} ms, rows ${result.rowCount}`)); // print each DB run
    console.log(`  average: ${avgDb.toFixed(2)} ms`); // print DB average
  } catch (err) {
    console.error('Benchmark error:', err); // log benchmark errors
  } finally {
    await pool.end(); // close DB pool
  }
})();
