import { Router } from 'express';
import { z } from 'zod';
import { db } from '../storage/jsonStore.js';
import { createOrderRecord, settleOrder } from '../services/orderService.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { generateId } from '../utils/crypto.js';

export const checkoutRouter = Router();

checkoutRouter.get('/order/:token', (req, res) => {
  const store = db.read();
  const order = store.orders.find((o) => o.token === req.params.token);
  if (!order) {
    res.status(404).json({ status: 'error', message: 'Payment link not found or expired.' });
    return;
  }

  const user = store.users.find((u) => u.id === order.userId);
  const plan = user ? store.plans.find((p) => p.id === user.planId) : undefined;
  const cashierMeta = order.cashierProviderId
    ? store.cashierCatalog.find((c) => c.id === order.cashierProviderId)
    : undefined;

  res.json({
    status: 'success',
    order: {
      id: order.id,
      token: order.token,
      orderId: order.orderId,
      amount: order.amount,
      routedAmount: order.routedAmount,
      currency: order.currency,
      status: order.status,
      utr: order.utr,
      remark: order.remark,
      customerName: order.customerName,
      upiUri: order.upiUri,
      upiVpa: order.upiVpa,
      cashierName: order.cashierName,
      cashierProviderId: order.cashierProviderId,
      cashierColor: cashierMeta?.color || '#0282AD',
      successUrl: order.successUrl,
      failedUrl: order.failedUrl,
      timeoutUrl: order.timeoutUrl,
      expiresAt: order.expiresAt,
      paidAt: order.paidAt,
      mode: order.mode,
    },
    branding: user?.branding || {
      companyName: 'GuruPay Merchant',
      logoUrl: '/assets/guru-logo.png',
      logoSize: 'medium',
      themeColor: '#0282AD',
      themePreset: 'cyan',
      supportNumber: '+91 9876543210',
      footerNote: 'Secured by GuruPay Gateway',
      showUpiApps: true,
      showQrCode: true,
      hideGuruPayBranding: false,
      enabledIntentApps: ['Paytm', 'PhonePe', 'GPay', 'MobiKwik'],
    },
    hideGuruPayBadge: Boolean(user?.branding.hideGuruPayBranding && plan?.hideBranding),
  });
});

const simulateSchema = z.object({
  outcome: z.enum(['Success', 'Failed', 'Timeout']),
  utr: z.string().optional(),
});

checkoutRouter.post(
  '/order/:token/simulate',
  asyncHandler(async (req, res) => {
    const body = simulateSchema.parse(req.body);
    try {
      const updated = await settleOrder({
        orderTokenOrId: String(req.params.token),
        outcome: body.outcome,
        utr: body.utr,
        actor: 'Checkout Sandbox Simulator',
      });
      res.json({ status: 'success', order: updated });
    } catch (err) {
      const status = (err as Error & { statusCode?: number }).statusCode || 500;
      res.status(status).json({
        status: 'error',
        message: err instanceof Error ? err.message : 'Unable to process simulation',
      });
    }
  })
);

checkoutRouter.get('/static/:slug', (req, res) => {
  const store = db.read();
  const link = store.staticPaylinks.find((s) => s.slug === req.params.slug);
  if (!link || !link.active) {
    res.status(404).json({ status: 'error', message: 'Static paylink not found or paused.' });
    return;
  }

  link.views += 1;
  const user = store.users.find((u) => u.id === link.userId);
  res.json({
    status: 'success',
    staticPaylink: link,
    branding: user?.branding,
  });
});

const staticInitiateSchema = z.object({
  amount: z.number().positive().optional(),
  customerName: z.string().trim().max(80).optional(),
  customerMobile: z.string().trim().max(15).optional(),
  customerEmail: z.string().trim().max(120).optional(),
  note: z.string().trim().max(140).optional(),
});

checkoutRouter.post(
  '/static/:slug/pay',
  asyncHandler(async (req, res) => {
    const body = staticInitiateSchema.parse(req.body);
    const store = db.read();
    const link = store.staticPaylinks.find((s) => s.slug === req.params.slug && s.active);
    if (!link) {
      res.status(404).json({ status: 'error', message: 'Static paylink not found or inactive.' });
      return;
    }

    const user = store.users.find((u) => u.id === link.userId);
    if (!user) {
      res.status(404).json({ status: 'error', message: 'Merchant not found.' });
      return;
    }

    const finalAmount =
      link.amountMode === 'fixed' ? link.fixedAmount : Number(body.amount || 0);
    if (link.amountMode === 'custom') {
      if (finalAmount < link.minAmount || finalAmount > link.maxAmount) {
        res.status(400).json({
          status: 'error',
          message: `Amount must be between ₹${link.minAmount} and ₹${link.maxAmount}.`,
        });
        return;
      }
    }

    const orderId = `ST_${generateId('o').slice(2).toUpperCase()}`;
    const { order, paymentUrl } = await createOrderRecord({
      user,
      amount: finalAmount,
      orderId,
      customerName: body.customerName || 'Static Link Customer',
      customerMobile: body.customerMobile || '',
      customerEmail: body.customerEmail || '',
      remark: body.note || link.title,
      staticPaylinkId: link.id,
      source: 'static_paylink',
      originUrl: req.headers.origin,
    });

    res.status(201).json({
      status: 'success',
      token: order.token,
      orderId: order.orderId,
      paymentUrl,
    });
  })
);
