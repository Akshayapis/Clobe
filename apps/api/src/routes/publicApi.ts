import { Router } from 'express';
import { z } from 'zod';
import { config } from '../config.js';
import { db } from '../storage/jsonStore.js';
import { createOrderRecord } from '../services/orderService.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { createRateLimiter } from '../middleware/rateLimit.js';

export const publicApiRouter = Router();

publicApiRouter.use(createRateLimiter(config.rateLimitWindowMs, config.apiRateLimitMaxRequests, 'public-api'));

const createOrderSchema = z.object({
  api_key: z.string().optional(),
  amount: z.union([z.number(), z.string()]).transform((v) => Number(v)).refine((n) => Number.isFinite(n) && n >= 1 && n <= 1_000_000, 'amount must be between 1.00 and 1000000.00'),
  order_id: z.string().trim().min(2).max(64).regex(/^[A-Za-z0-9_\-.]+$/, 'order_id can only contain letters, numbers, _, -, .'),
  customer_mobile: z.string().optional(),
  customer_name: z.string().optional(),
  remark: z.string().max(180).optional(),
  success_url: z.string().optional(),
  failed_url: z.string().optional(),
  timeout_url: z.string().optional(),
  callback_url: z.string().optional(),
});

const checkStatusSchema = z.object({
  api_key: z.string().optional(),
  order_id: z.string().trim().min(1),
});

function resolveUserByApiKey(req: import('express').Request, bodyKey?: string) {
  const apiKey = (bodyKey || (req.headers['x-guru-key'] as string) || '').trim();
  if (!apiKey) return null;
  const store = db.read();
  const user = store.users.find((u) => u.apiKey === apiKey || u.sandboxApiKey === apiKey);
  if (!user) return null;
  const mode: 'live' | 'sandbox' = user.sandboxApiKey === apiKey ? 'sandbox' : 'live';
  return { user, mode };
}

function getOrigin(req: import('express').Request): string {
  const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'http';
  const host = (req.headers['x-forwarded-host'] as string) || req.headers.host || `localhost:${config.port}`;
  if (req.headers.origin) return req.headers.origin;
  if (host.includes('e2b.app') || !host.includes(':4000')) return `${proto}://${host}`;
  return config.publicBaseUrl;
}

/**
 * Exact GuruPay Gateway API contract: POST /api/create-order
 */
publicApiRouter.post(
  '/create-order',
  asyncHandler(async (req, res) => {
    const body = createOrderSchema.parse(req.body);
    const resolved = resolveUserByApiKey(req, body.api_key);
    if (!resolved) {
      res.status(401).json({ status: 'error', message: 'Invalid or missing api_key' });
      return;
    }

    try {
      const { order, paymentUrl } = await createOrderRecord({
        user: resolved.user,
        amount: body.amount,
        orderId: body.order_id,
        customerMobile: body.customer_mobile || '',
        customerName: body.customer_name || 'Customer',
        remark: body.remark || '',
        successUrl: body.success_url || body.callback_url || '',
        failedUrl: body.failed_url || '',
        timeoutUrl: body.timeout_url || '',
        source: 'api',
        mode: resolved.mode,
        originUrl: getOrigin(req),
      });

      res.status(201).json({
        status: 'success',
        message: 'Order created successfully',
        order_id: order.orderId,
        payment_url: paymentUrl,
        routed_cashier: order.cashierName,
        routed_amount: order.routedAmount.toFixed(2),
      });
    } catch (err) {
      const status = (err as Error & { statusCode?: number }).statusCode || 500;
      res.status(status).json({
        status: 'error',
        message: err instanceof Error ? err.message : 'Unable to create order',
      });
    }
  })
);

/**
 * Exact GuruPay Gateway API contract: POST /api/check-status
 */
publicApiRouter.post(
  '/check-status',
  asyncHandler(async (req, res) => {
    const body = checkStatusSchema.parse(req.body);
    const resolved = resolveUserByApiKey(req, body.api_key);
    if (!resolved) {
      res.status(401).json({ status: 'error', message: 'Invalid or missing api_key' });
      return;
    }

    const store = db.read();
    const order = store.orders.find(
      (o) => o.userId === resolved.user.id && o.orderId === body.order_id
    );
    if (!order) {
      res.status(404).json({ status: 'error', message: 'Order not found' });
      return;
    }

    res.json({
      status: 'success',
      message: 'Transaction details fetched successfully',
      data: {
        order_id: order.orderId,
        status: order.status,
        amount: order.amount,
        routed_amount: order.routedAmount,
        created_at: order.createdAt.replace('T', ' ').slice(0, 19),
        remark: order.remark,
        utr: order.utr,
        customer_mobile: order.customerMobile,
        cashier_name: order.cashierName,
      },
    });
  })
);

/**
 * Public catalog summary for landing page & docs
 */
publicApiRouter.get('/public/catalog', (_req, res) => {
  const store = db.read();
  res.json({
    status: 'success',
    cashiers: store.cashierCatalog,
    plans: store.plans,
    stats: {
      supportedApps: store.cashierCatalog.length,
      paymentWindowMinutes: 10,
      verification: 'Automatic',
      routing: 'Round-robin',
    },
  });
});
