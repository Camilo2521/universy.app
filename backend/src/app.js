/**
 * FitTracker Backend API
 * Express server entry point
 */

require('dotenv').config();

const express = require('express');
const helmet  = require('helmet');
const cors    = require('cors');
const morgan  = require('morgan');
const routes  = require('./routes');

const app  = express();
const PORT = process.env.PORT || 3000;

// ── MIDDLEWARE ────────────────────────────────────────────────
app.use(helmet());

const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:8080')
  .split(',')
  .map(o => o.trim());

app.use(cors({
  origin: (origin, cb) => {
    // Allow requests with no origin (mobile apps, curl, etc.)
    if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
    cb(new Error(`Origin ${origin} not allowed by CORS`));
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-user-id']
}));

app.use(express.json({ limit: '1mb' }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// ── ROUTES ────────────────────────────────────────────────────
app.use('/api',    routes);
app.use('/api/v1', require('./routes/v1'));

// ── HEALTH CHECK UNIFICADO ────────────────────────────────────
app.get('/health', async (_req, res) => {
  const sqliteDb = require('./db/connection');
  const pg       = require('./db/postgres');
  const { FLAGS } = require('./middleware/featureFlags');

  const checks = { node: 'ok', sqlite: 'unknown', postgres: 'unknown', python: 'unknown' };

  try { sqliteDb.prepare('SELECT 1').get(); checks.sqlite = 'ok'; }
  catch (e) { checks.sqlite = `error: ${e.message}`; }

  checks.postgres = await pg.healthCheck();

  try {
    const pyRes = await fetch(
      `${process.env.PYTHON_SERVICE_URL || 'http://localhost:8000'}/health`,
      { signal: AbortSignal.timeout(2000) }
    );
    const data = await pyRes.json();
    checks.python = data.status || 'ok';
  } catch { checks.python = 'unavailable'; }

  const allOk = checks.sqlite === 'ok'
    && ['ok', 'unavailable', 'no_config'].includes(checks.postgres);

  res.status(allOk ? 200 : 503).json({
    status:        allOk ? 'ok' : 'degraded',
    version:       '2.0.0',
    timestamp:     new Date().toISOString(),
    checks,
    feature_flags: FLAGS,
  });
});

// ── ERROR HANDLING ────────────────────────────────────────────
app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  const message = err.expose || process.env.NODE_ENV !== 'production'
    ? err.message
    : 'Internal server error';
  res.status(status).json({ error: message });
});

// 404
app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ── START ─────────────────────────────────────────────────────
app.listen(PORT, () => {
  const { FLAGS } = require('./middleware/featureFlags');
  console.log(`✅ FitTracker API v2 running on http://localhost:${PORT}`);
  console.log(`   Environment  : ${process.env.NODE_ENV || 'development'}`);
  console.log(`   DB path      : ${process.env.DB_PATH || '../database/fittracker.db'}`);
  console.log(`   Python svc   : ${process.env.PYTHON_SERVICE_URL || 'http://localhost:8000'}`);
  console.log(`   Flags activos: ${Object.entries(FLAGS).filter(([,v])=>v).map(([k])=>k).join(', ') || 'ninguno'}`);
});

module.exports = app;
