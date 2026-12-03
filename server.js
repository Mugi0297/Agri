require('dotenv').config();
const express = require('express');
const path = require('path');

const { router: authRouter, ensureUsersSeeded } = require('./routes/auth');
const theniDataRouter = require('./routes/theniData');
const aiRouter = require('./routes/ai');
const weatherRouter = require('./routes/weather');
const marketRouter = require('./routes/market');
const requestsRouter = require('./routes/requests');
const adminRouter = require('./routes/admin');
const exportImportRouter = require('./routes/exportImport');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// Allow local development previews (e.g. Live Server or file://) to reach the Express API
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.header('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

// Serve static frontend files
app.use(express.static(path.join(__dirname, 'public')));

// REST API routes
app.use('/api/auth', authRouter);
app.use('/api', theniDataRouter);
app.use('/api', aiRouter);
app.use('/api/weather', weatherRouter);
app.use('/api/market-prices', marketRouter);
app.use('/api/requests', requestsRouter);
app.use('/api/admin', adminRouter);
app.use('/api/export-import', exportImportRouter);

// Health endpoint
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    app: 'AI Smart Agriculture - Theni District',
    storage: process.env.VERCEL === '1' ? 'JSON reference data + MySQL runtime storage' : 'Local JSON + MySQL trade enquiries',
    timestamp: new Date().toISOString()
  });
});

// Handle unknown /api routes with JSON 404
app.use('/api', (_req, res) => {
  res.status(404).json({ ok: false, error: 'API endpoint not found.' });
});

// Global error handler
app.use((err, _req, res, _next) => {
  console.error('Server error:', err);
  const status = err.status || 500;
  const message = status >= 500 && status !== 503 ? 'Internal server error.' : (err.message || 'Internal server error');
  res.status(status).json({
    ok: false,
    error: message,
    ...(err.error_ta ? { error_ta: err.error_ta } : {})
  });
});

function startServer(port) {
  const server = app.listen(port, () => {
    const address = server.address();
    console.log(`AI Smart Agriculture (Theni District) running at http://localhost:${address.port}`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE' && port < 65535) {
      console.warn(`Port ${port} is already in use; trying port ${port + 1}.`);
      startServer(port + 1);
      return;
    }

    console.error(`Unable to start the server on port ${port}:`, err.message);
    process.exitCode = 1;
  });
}

if (require.main === module) {
  ensureUsersSeeded().then(() => startServer(PORT)).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = app;
