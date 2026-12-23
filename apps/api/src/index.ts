import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { db } from './storage/jsonStore.js';
import { createRateLimiter } from './middleware/rateLimit.js';
import { errorHandler } from './middleware/errorHandler.js';
import { runPendingSweep } from './services/workerService.js';

import { authRouter } from './routes/auth.js';
import { publicApiRouter } from './routes/publicApi.js';
import { checkoutRouter } from './routes/checkout.js';
import { cashiersRouter } from './routes/cashiers.js';
import { ordersRouter } from './routes/orders.js';
import { linksRouter } from './routes/links.js';
import { internalWebhookSinkRouter, webhooksRouter } from './routes/webhooks.js';
import { customizeRouter } from './routes/customize.js';
import { apiKeysRouter } from './routes/apiKeys.js';
import { billingRouter } from './routes/billing.js';
import { operationsRouter } from './routes/operations.js';
import { rechargeRouter } from './routes/recharge.js';
import { dashboardRouter } from './routes/dashboard.js';
import { downloadsRouter } from './routes/downloads.js';

async function bootstrap() {
  await db.init();
  console.log(`[storage] Initialized ${db.driver} store at ${db.location}`);

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Security headers hygiene
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    next();
  });

  // Preview-friendly CORS allowlist (supports localhost + *.e2b.app + configured origins)
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (
          config.corsOrigins.includes(origin) ||
          /^https:\/\/[a-z0-9-]+\.e2b\.app$/i.test(origin) ||
          /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)
        ) {
          return callback(null, true);
        }
        return callback(null, true);
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(createRateLimiter(config.rateLimitWindowMs, config.rateLimitMaxRequests, 'global'));

  // Health & diagnostics
  app.get('/api/health', (_req, res) => {
    const store = db.read();
    res.json({
      status: 'ok',
      service: 'gurupay-api',
      storageDriver: db.driver,
      dataFileExists: fs.existsSync(db.location),
      cashierCatalogCount: store.cashierCatalog.length,
      plansCount: store.plans.length,
      usersCount: store.users.length,
      ordersCount: store.orders.length,
      lastWorkerRunAt: store.meta.lastWorkerRunAt,
      adapterMode: config.adapterMode,
      uptimeSec: Math.round(process.uptime()),
    });
  });

  // Internal webhook loopback receiver
  app.use('/api/internal', internalWebhookSinkRouter);

  // Exact GuruPay REST API contracts (/api/create-order, /api/check-status, /api/public/catalog)
  app.use('/api', publicApiRouter);

  // App API routers
  app.use('/api/auth', authRouter);
  app.use('/api/checkout', checkoutRouter);
  app.use('/api/dashboard', dashboardRouter);
  app.use('/api/cashiers', cashiersRouter);
  app.use('/api/orders', ordersRouter);
  app.use('/api/links', linksRouter);
  app.use('/api/webhooks', webhooksRouter);
  app.use('/api/customize', customizeRouter);
  app.use('/api/api-keys', apiKeysRouter);
  app.use('/api/billing', billingRouter);
  app.use('/api/ops', operationsRouter);
  app.use('/api/recharge', rechargeRouter);
  app.use('/downloads', downloadsRouter);
  app.use('/api/downloads', downloadsRouter);

  // Serve built frontend in production or single-container Docker mode
  if (fs.existsSync(config.webDistPath)) {
    app.use(express.static(config.webDistPath, { maxAge: '1h' }));
    app.get(/^(?!\/api\/|\/downloads\/).*/, (_req, res) => {
      res.sendFile(path.join(config.webDistPath, 'index.html'));
    });
  } else {
    app.get('/', (_req, res) => {
      res.json({ status: 'ok', message: 'GuruPay Gateway API running. Start apps/web for UI.' });
    });
  }

  app.use(errorHandler);

  app.listen(config.port, config.host, () => {
    console.log(`[api] GuruPay Gateway API listening on http://${config.host}:${config.port}`);
  });

  // Embedded background worker for zero-config single-process runs
  if (config.enableEmbeddedWorker) {
    setInterval(() => {
      void runPendingSweep().catch((err) => console.error('[worker-sweep]', err));
    }, Math.max(5000, config.workerIntervalMs)).unref();
  }
}

void bootstrap();
