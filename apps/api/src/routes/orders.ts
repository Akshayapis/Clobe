import { Router } from 'express';
import { z } from 'zod';
import { db } from '../storage/jsonStore.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { createOrderRecord, refundOrder, settleOrder } from '../services/orderService.js';
import { dispatchOrderWebhooks } from '../adapters/webhookAdapter.js';
import { buildCsv } from '../utils/csv.js';
import { generateId } from '../utils/crypto.js';

export const ordersRouter = Router();
ordersRouter.use(requireAuth);

ordersRouter.get('/', (req: AuthedRequest, res) => {
  const store = db.read();
  const user = req.user!;
  const status = String(req.query.status || '').trim();
  const cashier = String(req.query.cashier || '').trim();
  const search = String(req.query.search || '').trim().toLowerCase();

  let list = store.orders.filter((o) => o.userId === user.id);
  if (status && status !== 'all') {
    list = list.filter((o) => o.status.toLowerCase() === status.toLowerCase());
  }
  if (cashier && cashier !== 'all') {
    list = list.filter((o) => o.cashierId === cashier || o.cashierProviderId === cashier);
  }
  if (search) {
    list = list.filter(
      (o) =>
        o.orderId.toLowerCase().includes(search) ||
        o.utr.toLowerCase().includes(search) ||
        o.customerMobile.includes(search) ||
        o.customerName.toLowerCase().includes(search) ||
        o.remark.toLowerCase().includes(search)
    );
  }

  res.json({
    status: 'success',
    orders: list,
    total: list.length,
  });
});

ordersRouter.get('/export.csv', (req: AuthedRequest, res) => {
  const store = db.read();
  const user = req.user!;
  const list = store.orders.filter((o) => o.userId === user.id);
  const csv = buildCsv(
    ['Order ID', 'Amount (INR)', 'Routed Amount', 'Status', 'UTR', 'Cashier', 'Customer', 'Mobile', 'Source', 'Remark', 'Created At'],
    list.map((o) => [
      o.orderId,
      o.amount.toFixed(2),
      o.routedAmount.toFixed(2),
      o.status,
      o.utr,
      o.cashierName,
      o.customerName,
      o.customerMobile,
      o.source,
      o.remark,
      o.createdAt,
    ])
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="gurupay-transactions.csv"');
  res.send(csv);
});

const manualCreateSchema = z.object({
  amount: z.number().min(1).max(1_000_000),
  orderId: z.string().trim().min(2).max(64).optional(),
  customerName: z.string().trim().max(80).optional(),
  customerMobile: z.string().trim().max(15).optional(),
  remark: z.string().trim().max(140).optional(),
  cashierId: z.string().nullable().optional(),
});

ordersRouter.post(
  '/create',
  asyncHandler(async (req: AuthedRequest, res) => {
    const body = manualCreateSchema.parse(req.body);
    const orderId = body.orderId || `ORD_${generateId('m').slice(2).toUpperCase()}`;
    const { order, paymentUrl, routeReason } = await createOrderRecord({
      user: req.user!,
      amount: body.amount,
      orderId,
      customerName: body.customerName,
      customerMobile: body.customerMobile,
      remark: body.remark,
      preferredCashierId: body.cashierId,
      source: 'manual',
      originUrl: req.headers.origin,
    });
    res.status(201).json({ status: 'success', order, paymentUrl, routeReason });
  })
);

const verifySchema = z.object({
  outcome: z.enum(['Success', 'Failed', 'Timeout']).default('Success'),
  utr: z.string().optional(),
});

ordersRouter.post(
  '/:id/verify',
  asyncHandler(async (req: AuthedRequest, res) => {
    const body = verifySchema.parse(req.body);
    try {
      const updated = await settleOrder({
        orderTokenOrId: String(req.params.id),
        userId: req.user!.id,
        outcome: body.outcome,
        utr: body.utr,
        actor: `Merchant Dashboard (${req.user!.name})`,
      });
      res.json({ status: 'success', order: updated });
    } catch (err) {
      const status = (err as Error & { statusCode?: number }).statusCode || 500;
      res.status(status).json({ status: 'error', message: err instanceof Error ? err.message : 'Verification failed' });
    }
  })
);

ordersRouter.post(
  '/:id/refund',
  asyncHandler(async (req: AuthedRequest, res) => {
    const reason = String(req.body?.reason || 'Merchant initiated refund').slice(0, 160);
    try {
      const updated = await refundOrder(req.user!.id, String(req.params.id), reason);
      res.json({ status: 'success', order: updated });
    } catch (err) {
      const status = (err as Error & { statusCode?: number }).statusCode || 500;
      res.status(status).json({ status: 'error', message: err instanceof Error ? err.message : 'Refund failed' });
    }
  })
);

ordersRouter.post(
  '/:id/resend-webhook',
  asyncHandler(async (req: AuthedRequest, res) => {
    const store = db.read();
    const order = store.orders.find((o) => o.id === req.params.id && o.userId === req.user!.id);
    if (!order) {
      res.status(404).json({ status: 'error', message: 'Order not found' });
      return;
    }
    const event =
      order.status === 'Success'
        ? 'payment.success'
        : order.status === 'Refunded'
          ? 'refund.processed'
          : order.status === 'Timeout'
            ? 'payment.timeout'
            : 'payment.failed';
    await dispatchOrderWebhooks(order, event);
    res.json({ status: 'success', message: `Webhook (${event}) dispatched for ${order.orderId}.` });
  })
);
