import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { config } from './config.js';
import { initDb, closeDb, getDbMode } from './db/index.js';
import { seedDatabase } from './db/seed.js';

import authRoutes from './routes/auth.js';
import catalogRoutes from './routes/catalog.js';
import customerRoutes from './routes/customer.js';
import orderRoutes from './routes/orders.js';
import webhookRoutes from './routes/webhooks.js';
import adminRoutes from './routes/admin.js';

const app = express();

// Security headers
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

// CORS
app.use(
  cors({
    origin(origin, cb) {
      if (!origin || config.corsOrigins.includes(origin) || !config.isProd) {
        return cb(null, true);
      }
      cb(new Error('Blocked by CORS policy'));
    },
    credentials: true,
  })
);

// Rate limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests — please wait a moment and try again.' },
});

const strictLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Rate limit exceeded for sensitive endpoint. Try again shortly.' },
});

// IMPORTANT: Mount Razorpay webhook with raw body parser BEFORE express.json()
// so HMAC-SHA256 signature verification runs against the exact signed byte buffer.
app.use('/api/webhooks', express.raw({ type: 'application/json', limit: '2mb' }), webhookRoutes);

// Standard JSON parsing for all other routes
app.use(express.json({ limit: '1mb' }));
app.use('/api', apiLimiter);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'siri-handlooms-api',
    env: config.env,
    database: getDbMode(),
    razorpayMode: config.razorpay.isLiveConfigured ? 'live' : 'test',
    emailMode: config.smtp.isConfigured ? 'smtp' : 'outbox_log',
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api/auth', strictLimiter, authRoutes);
app.use('/api', catalogRoutes);
app.use('/api', customerRoutes);
app.use('/api/orders', strictLimiter, orderRoutes);
app.use('/api/admin', adminRoutes);

// 404 fallback (Express 5 compatible)
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

// Centralized error handler
app.use((err, _req, res, _next) => {
  console.error('[API Error]', err.message);
  const status = err.status || 500;
  res.status(status).json({
    error: status >= 500 && config.isProd ? 'Internal server error' : err.message,
  });
});

async function start() {
  await initDb();
  await seedDatabase();

  const server = app.listen(config.port, () => {
    console.log('');
    console.log('======================================================');
    console.log(`  Siri Handlooms API listening on http://localhost:${config.port}`);
    console.log(`  Database : ${getDbMode() === 'pg' ? 'PostgreSQL (DATABASE_URL)' : 'Embedded PostgreSQL (PGlite)'}`);
    console.log(`  Razorpay : ${config.razorpay.isLiveConfigured ? 'LIVE keys active' : 'TEST mode (signed local webhooks enabled)'}`);
    console.log(`  Email    : ${config.smtp.isConfigured ? 'SMTP active' : 'Logged to email_notifications outbox'}`);
    console.log('======================================================');
    console.log('');
  });

  const shutdown = async () => {
    console.log('\n[Server] Shutting down gracefully...');
    server.close(async () => {
      await closeDb();
      process.exit(0);
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error('[Server] Fatal startup error:', err);
  process.exit(1);
});
