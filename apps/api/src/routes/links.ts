import { Router } from 'express';
import { z } from 'zod';
import { db } from '../storage/jsonStore.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { createOrderRecord } from '../services/orderService.js';
import { appendLog } from '../adapters/upiAdapter.js';
import { generateId } from '../utils/crypto.js';

export const linksRouter = Router();
linksRouter.use(requireAuth);

// ── Dynamic Payment Links ──
linksRouter.get('/payment', (req: AuthedRequest, res) => {
  const store = db.read();
  const list = store.paymentLinks.filter((l) => l.userId === req.user!.id);
  res.json({ status: 'success', links: list });
});

const createPaymentLinkSchema = z.object({
  title: z.string().trim().min(2).max(100),
  description: z.string().trim().max(240).optional().default(''),
  amount: z.number().min(1).max(1_000_000),
  customerMobile: z.string().trim().max(15).optional().default(''),
  remark: z.string().trim().max(140).optional().default(''),
  reusable: z.boolean().optional().default(false),
  cashierId: z.string().nullable().optional().default(null),
  expiryHours: z.number().min(1).max(720).optional().default(24),
  successUrl: z.string().trim().optional().default(''),
  failedUrl: z.string().trim().optional().default(''),
  timeoutUrl: z.string().trim().optional().default(''),
});

linksRouter.post(
  '/payment',
  asyncHandler(async (req: AuthedRequest, res) => {
    const body = createPaymentLinkSchema.parse(req.body);
    const user = req.user!;
    const orderId = `LNK_${generateId('p').slice(2).toUpperCase()}`;
    const { order, paymentUrl } = await createOrderRecord({
      user,
      amount: body.amount,
      orderId,
      customerMobile: body.customerMobile,
      remark: body.remark || body.title,
      preferredCashierId: body.cashierId,
      successUrl: body.successUrl,
      failedUrl: body.failedUrl,
      timeoutUrl: body.timeoutUrl,
      source: 'payment_link',
      originUrl: req.headers.origin,
    });

    let linkRecord: unknown;
    await db.update((store) => {
      const link = {
        id: generateId('lnk'),
        userId: user.id,
        title: body.title,
        description: body.description,
        amount: Number(body.amount.toFixed(2)),
        customerMobile: body.customerMobile,
        remark: body.remark || body.title,
        reusable: body.reusable,
        cashierId: body.cashierId,
        successUrl: body.successUrl,
        failedUrl: body.failedUrl,
        timeoutUrl: body.timeoutUrl,
        orderToken: order.token,
        active: true,
        paidCount: 0,
        totalCollected: 0,
        expiresAt: new Date(Date.now() + body.expiryHours * 3_600_000).toISOString(),
        createdAt: new Date().toISOString(),
      };
      const ord = store.orders.find((o) => o.id === order.id);
      if (ord) ord.paymentLinkId = link.id;
      store.paymentLinks.unshift(link);
      appendLog(store, user.id, 'info', 'api', `Created payment link "${link.title}" (₹${link.amount.toFixed(2)})`);
      linkRecord = link;
    });

    res.status(201).json({ status: 'success', link: linkRecord, paymentUrl });
  })
);

linksRouter.patch(
  '/payment/:id',
  asyncHandler(async (req: AuthedRequest, res) => {
    await db.update((store) => {
      const link = store.paymentLinks.find((l) => l.id === req.params.id && l.userId === req.user!.id);
      if (!link) return;
      if (typeof req.body?.active === 'boolean') link.active = req.body.active;
    });
    res.json({ status: 'success' });
  })
);

linksRouter.delete(
  '/payment/:id',
  asyncHandler(async (req: AuthedRequest, res) => {
    await db.update((store) => {
      store.paymentLinks = store.paymentLinks.filter((l) => !(l.id === req.params.id && l.userId === req.user!.id));
    });
    res.json({ status: 'success' });
  })
);

// ── Static Paylinks ──
linksRouter.get('/static', (req: AuthedRequest, res) => {
  const store = db.read();
  const plan = store.plans.find((p) => p.id === req.user!.planId) || store.plans[0];
  const list = store.staticPaylinks.filter((s) => s.userId === req.user!.id);
  res.json({
    status: 'success',
    links: list,
    limit: plan.staticPaylinksLimit,
  });
});

const createStaticSchema = z.object({
  title: z.string().trim().min(2).max(100),
  slug: z.string().trim().min(2).max(60).regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens').optional(),
  description: z.string().trim().max(240).optional().default(''),
  amountMode: z.enum(['fixed', 'custom']),
  fixedAmount: z.number().min(0).max(1_000_000).optional().default(0),
  minAmount: z.number().min(1).max(1_000_000).optional().default(10),
  maxAmount: z.number().min(1).max(1_000_000).optional().default(100000),
  collectEmail: z.boolean().optional().default(false),
  collectMobile: z.boolean().optional().default(true),
  collectNote: z.boolean().optional().default(true),
});

linksRouter.post(
  '/static',
  asyncHandler(async (req: AuthedRequest, res) => {
    const body = createStaticSchema.parse(req.body);
    const user = req.user!;
    let created: unknown;

    await db.update((store) => {
      const slugBase =
        body.slug ||
        body.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '')
          .slice(0, 32) ||
        'pay';
      let slug = slugBase;
      let suffix = 1;
      while (store.staticPaylinks.some((s) => s.slug === slug)) {
        suffix += 1;
        slug = `${slugBase}-${suffix}`;
      }

      const record = {
        id: generateId('stlnk'),
        userId: user.id,
        slug,
        title: body.title,
        description: body.description,
        amountMode: body.amountMode,
        fixedAmount: body.amountMode === 'fixed' ? Math.max(1, Number(body.fixedAmount.toFixed(2))) : 0,
        minAmount: body.minAmount,
        maxAmount: body.maxAmount,
        collectEmail: body.collectEmail,
        collectMobile: body.collectMobile,
        collectNote: body.collectNote,
        active: true,
        views: 0,
        paidCount: 0,
        totalCollected: 0,
        createdAt: new Date().toISOString(),
      };
      store.staticPaylinks.unshift(record);
      appendLog(store, user.id, 'info', 'api', `Created static paylink /pay/static/${slug}`);
      created = record;
    });

    res.status(201).json({ status: 'success', link: created });
  })
);

linksRouter.patch(
  '/static/:id',
  asyncHandler(async (req: AuthedRequest, res) => {
    await db.update((store) => {
      const link = store.staticPaylinks.find((l) => l.id === req.params.id && l.userId === req.user!.id);
      if (!link) return;
      if (typeof req.body?.active === 'boolean') link.active = req.body.active;
      if (typeof req.body?.title === 'string') link.title = req.body.title.trim().slice(0, 100);
    });
    res.json({ status: 'success' });
  })
);

linksRouter.delete(
  '/static/:id',
  asyncHandler(async (req: AuthedRequest, res) => {
    await db.update((store) => {
      store.staticPaylinks = store.staticPaylinks.filter((l) => !(l.id === req.params.id && l.userId === req.user!.id));
    });
    res.json({ status: 'success' });
  })
);
