const express = require('express'); // import Express framework
const cors = require('cors'); // import CORS middleware to allow cross-origin requests
const dotenv = require('dotenv'); // import dotenv to load environment variables
const authRoutes = require('./routes/auth'); // import authentication route handlers
const userRoutes = require('./routes/users'); // import user CRUD route handlers
const { getCache, setCache } = require('./middleware/cache'); // import cache utility functions

dotenv.config(); // load .env file values into process.env

const app = express(); // create the Express app instance
const port = process.env.PORT || 4000; // select port from env or default to 4000

app.use(cors()); // enable CORS for all incoming requests
app.use(express.json()); // enable JSON body parsing for request payloads

app.use('/api/auth', authRoutes); // mount auth routes under /api/auth
app.use('/api/users', userRoutes); // mount user routes under /api/users

app.get('/', (req, res) => {
  res.json({ status: 'API server is running', port }); // root route returns basic service status
});

app.get('/api/dashboard', async (req, res) => {
  try {
    const cacheKey = 'dashboard-metrics'; // key used for cached dashboard metrics
    const cachedMetrics = getCache(cacheKey); // attempt to read cached values
    if (cachedMetrics) {
      return res.json({ ...cachedMetrics, cached: true }); // return cached data if available
    }

    const metrics = {
      activeUsers: Math.floor(Math.random() * 137) + 18, // fake active user metric
      transactions: Math.floor(Math.random() * 4900) + 100, // fake transaction count
      avgResponseTime: Math.floor(Math.random() * 120) + 28, // fake API latency ms
      serverStatus: 'Operational', // static health status string
      timestamp: new Date().toISOString() // current timestamp for freshness
    };

    setCache(cacheKey, metrics, 3000); // cache the generated metrics for 3 seconds
    return res.json(metrics); // return the metrics response
  } catch (error) {
    console.error('API error', error); // log any error on the server side
    res.status(500).json({ error: 'Unable to load dashboard data.' }); // send error response
  }
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() }); // simple health endpoint
});

app.listen(port, () => {
  console.log(`API server listening on http://localhost:${port}`); // start server and log active port
});
