import { Router } from 'express';
import { z } from 'zod';
import { db } from '../storage/jsonStore.js';
import { requireAuth, sanitizeUser, type AuthedRequest } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { appendLog } from '../adapters/upiAdapter.js';
import { generateId, hashPassword, verifyPassword } from '../utils/crypto.js';

export const operationsRouter = Router();

// Public tutorials/faqs helper inside authenticated area too
operationsRouter.get('/tutorials', (_req, res) => {
  const store = db.read();
  res.json({ status: 'success', tutorials: store.tutorials, faqs: store.faqs });
});

operationsRouter.use(requireAuth);

// ── Settings ──
operationsRouter.get('/settings', (req: AuthedRequest, res) => {
  const store = db.read();
  const user = req.user!;
  const sessions = store.sessions
    .filter((s) => s.userId === user.id)
    .map((s) => ({
      id: s.id,
      deviceLabel: s.deviceLabel,
      ip: s.ip,
      createdAt: s.createdAt,
      lastActiveAt: s.lastActiveAt,
      isCurrent: s.tokenHash === req.sessionTokenHash,
    }));

  res.json({ status: 'success', user: sanitizeUser(user), sessions });
});

operationsRouter.put(
  '/settings/profile',
  asyncHandler(async (req: AuthedRequest, res) => {
    const schema = z.object({
      name: z.string().trim().min(2).max(60),
      companyName: z.string().trim().min(2).max(80),
      email: z.string().trim().email(),
      themePreference: z.enum(['light', 'dark', 'system']).optional(),
      twoFactorEnabled: z.boolean().optional(),
      notifications: z
        .object({
          telegramEnabled: z.boolean(),
          telegramChatId: z.string().max(64),
          emailAlerts: z.boolean(),
          expiryWarnings: z.boolean(),
          soundboxAutoAnnounce: z.boolean(),
        })
        .optional(),
    });
    const body = schema.parse(req.body);
    let updated: unknown;
    await db.update((store) => {
      const user = store.users.find((u) => u.id === req.user!.id)!;
      user.name = body.name;
      user.companyName = body.companyName;
      user.email = body.email.toLowerCase();
      if (body.themePreference) user.themePreference = body.themePreference;
      if (typeof body.twoFactorEnabled === 'boolean') user.twoFactorEnabled = body.twoFactorEnabled;
      if (body.notifications) {
        user.notifications = { ...user.notifications, ...body.notifications };
      }
      user.updatedAt = new Date().toISOString();
      appendLog(store, user.id, 'info', 'auth', 'Account profile & notification settings updated');
      updated = sanitizeUser(user);
    });
    res.json({ status: 'success', user: updated });
  })
);

operationsRouter.put(
  '/settings/password',
  asyncHandler(async (req: AuthedRequest, res) => {
    const schema = z.object({
      currentPassword: z.string().min(1),
      newPassword: z.string().min(8, 'New password must be at least 8 characters'),
    });
    const body = schema.parse(req.body);
    await db.update((store) => {
      const user = store.users.find((u) => u.id === req.user!.id)!;
      if (!verifyPassword(body.currentPassword, user.passwordHash, user.passwordSalt)) {
        const err = new Error('Current password is incorrect');
        (err as Error & { statusCode?: number }).statusCode = 400;
        throw err;
      }
      const next = hashPassword(body.newPassword);
      user.passwordHash = next.hash;
      user.passwordSalt = next.salt;
      user.updatedAt = new Date().toISOString();
      appendLog(store, user.id, 'warn', 'auth', 'Account password changed');
    }).catch((err: Error & { statusCode?: number }) => {
      res.status(err.statusCode || 500).json({ status: 'error', message: err.message });
    });
    if (!res.headersSent) res.json({ status: 'success', message: 'Password updated successfully.' });
  })
);

operationsRouter.post(
  '/settings/revoke-sessions',
  asyncHandler(async (req: AuthedRequest, res) => {
    await db.update((store) => {
      store.sessions = store.sessions.filter(
        (s) => s.userId !== req.user!.id || s.tokenHash === req.sessionTokenHash
      );
    });
    res.json({ status: 'success', message: 'Other active sessions revoked.' });
  })
);

operationsRouter.get('/settings/export', (req: AuthedRequest, res) => {
  const store = db.read();
  const uid = req.user!.id;
  const snapshot = {
    exportedAt: new Date().toISOString(),
    user: sanitizeUser(req.user!),
    cashiers: store.connectedCashiers.filter((c) => c.userId === uid),
    orders: store.orders.filter((o) => o.userId === uid),
    paymentLinks: store.paymentLinks.filter((l) => l.userId === uid),
    staticPaylinks: store.staticPaylinks.filter((s) => s.userId === uid),
    walletTransactions: store.walletTransactions.filter((t) => t.userId === uid),
    rechargeOrders: store.rechargeOrders.filter((r) => r.userId === uid),
  };
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', 'attachment; filename="gurupay-merchant-export.json"');
  res.send(JSON.stringify(snapshot, null, 2));
});

// ── Support Tickets ──
operationsRouter.get('/tickets', (req: AuthedRequest, res) => {
  const store = db.read();
  res.json({
    status: 'success',
    tickets: store.tickets.filter((t) => t.userId === req.user!.id),
  });
});

operationsRouter.post(
  '/tickets',
  asyncHandler(async (req: AuthedRequest, res) => {
    const schema = z.object({
      subject: z.string().trim().min(4).max(120),
      category: z.enum(['cashier', 'api', 'webhook', 'billing', 'recharge', 'general']),
      priority: z.enum(['low', 'medium', 'high']).default('medium'),
      message: z.string().trim().min(6).max(2000),
    });
    const body = schema.parse(req.body);
    let ticket: unknown;
    await db.update((store) => {
      const now = new Date().toISOString();
      const record = {
        id: `TKT_${Math.floor(1000 + Math.random() * 9000)}`,
        userId: req.user!.id,
        subject: body.subject,
        category: body.category,
        priority: body.priority,
        status: 'open' as const,
        messages: [
          {
            id: generateId('msg'),
            senderRole: 'merchant' as const,
            senderName: req.user!.name,
            message: body.message,
            createdAt: now,
          },
          {
            id: generateId('msg'),
            senderRole: 'support' as const,
            senderName: 'GuruPay Support Bot',
            message: 'Thanks for reaching out! Your ticket is logged in our local support queue. A specialist typically responds within 2 hours.',
            createdAt: new Date(Date.now() + 1000).toISOString(),
          },
        ],
        createdAt: now,
        updatedAt: now,
      };
      store.tickets.unshift(record);
      ticket = record;
    });
    res.status(201).json({ status: 'success', ticket });
  })
);

operationsRouter.post(
  '/tickets/:id/reply',
  asyncHandler(async (req: AuthedRequest, res) => {
    const message = String(req.body?.message || '').trim();
    if (message.length < 2) {
      res.status(400).json({ status: 'error', message: 'Enter a reply message.' });
      return;
    }
    let ticket: unknown;
    await db.update((store) => {
      const t = store.tickets.find((x) => x.id === req.params.id && x.userId === req.user!.id);
      if (!t) return;
      const now = new Date().toISOString();
      t.messages.push({
        id: generateId('msg'),
        senderRole: 'merchant',
        senderName: req.user!.name,
        message,
        createdAt: now,
      });
      t.updatedAt = now;
      if (t.status === 'resolved' || t.status === 'closed') t.status = 'open';
      ticket = t;
    });
    res.json({ status: 'success', ticket });
  })
);

operationsRouter.patch(
  '/tickets/:id',
  asyncHandler(async (req: AuthedRequest, res) => {
    const status = req.body?.status;
    if (!['open', 'in_progress', 'resolved', 'closed'].includes(status)) {
      res.status(400).json({ status: 'error', message: 'Invalid status' });
      return;
    }
    await db.update((store) => {
      const t = store.tickets.find((x) => x.id === req.params.id && x.userId === req.user!.id);
      if (!t) return;
      t.status = status;
      t.updatedAt = new Date().toISOString();
    });
    res.json({ status: 'success' });
  })
);

// ── Manage Staff ──
operationsRouter.get('/staff', (req: AuthedRequest, res) => {
  const store = db.read();
  res.json({
    status: 'success',
    staff: store.staff.filter((s) => s.userId === req.user!.id),
  });
});

operationsRouter.post(
  '/staff',
  asyncHandler(async (req: AuthedRequest, res) => {
    const schema = z.object({
      name: z.string().trim().min(2).max(60),
      mobile: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'),
      email: z.string().trim().email(),
      role: z.enum(['admin', 'manager', 'cashier_operator', 'viewer']),
      permissions: z.array(z.string()).min(1),
    });
    const body = schema.parse(req.body);
    let member: unknown;
    await db.update((store) => {
      const now = new Date().toISOString();
      const record = {
        id: generateId('stf'),
        userId: req.user!.id,
        name: body.name,
        mobile: body.mobile,
        email: body.email.toLowerCase(),
        role: body.role,
        permissions: body.permissions,
        active: true,
        lastActiveAt: now,
        createdAt: now,
      };
      store.staff.unshift(record);
      appendLog(store, req.user!.id, 'info', 'auth', `Added staff member ${record.name} (${record.role})`);
      member = record;
    });
    res.status(201).json({ status: 'success', member });
  })
);

operationsRouter.patch(
  '/staff/:id',
  asyncHandler(async (req: AuthedRequest, res) => {
    await db.update((store) => {
      const m = store.staff.find((s) => s.id === req.params.id && s.userId === req.user!.id);
      if (!m) return;
      if (typeof req.body?.active === 'boolean') m.active = req.body.active;
      if (Array.isArray(req.body?.permissions)) m.permissions = req.body.permissions;
      if (req.body?.role) m.role = req.body.role;
    });
    res.json({ status: 'success' });
  })
);

operationsRouter.delete(
  '/staff/:id',
  asyncHandler(async (req: AuthedRequest, res) => {
    await db.update((store) => {
      store.staff = store.staff.filter((s) => !(s.id === req.params.id && s.userId === req.user!.id));
    });
    res.json({ status: 'success' });
  })
);

// ── SoundBox ──
operationsRouter.get('/soundbox', (req: AuthedRequest, res) => {
  const store = db.read();
  const uid = req.user!.id;
  res.json({
    status: 'success',
    autoAnnounce: req.user!.notifications.soundboxAutoAnnounce,
    devices: store.soundboxDevices.filter((d) => d.userId === uid),
    events: store.soundboxEvents.filter((e) => e.userId === uid),
  });
});

operationsRouter.post(
  '/soundbox/devices',
  asyncHandler(async (req: AuthedRequest, res) => {
    const schema = z.object({
      name: z.string().trim().min(2).max(60),
      language: z.enum(['en-IN', 'hi-IN', 'hinglish']).default('hinglish'),
      template: z.string().trim().min(5).max(200),
      volume: z.number().min(0.1).max(1).default(1),
      rate: z.number().min(0.5).max(1.5).default(0.95),
    });
    const body = schema.parse(req.body);
    let device: unknown;
    await db.update((store) => {
      const record = {
        id: generateId('sb'),
        userId: req.user!.id,
        name: body.name,
        pairingCode: `GP-${Math.floor(1000 + Math.random() * 9000)}`,
        language: body.language,
        volume: body.volume,
        rate: body.rate,
        template: body.template,
        online: true,
        batteryPct: 100,
        lastSpokeAt: null,
        createdAt: new Date().toISOString(),
      };
      store.soundboxDevices.unshift(record);
      appendLog(store, req.user!.id, 'success', 'soundbox', `Paired SoundBox device "${record.name}" (${record.pairingCode})`);
      device = record;
    });
    res.status(201).json({ status: 'success', device });
  })
);

operationsRouter.patch(
  '/soundbox/devices/:id',
  asyncHandler(async (req: AuthedRequest, res) => {
    await db.update((store) => {
      const d = store.soundboxDevices.find((x) => x.id === req.params.id && x.userId === req.user!.id);
      if (!d) return;
      if (typeof req.body?.online === 'boolean') d.online = req.body.online;
      if (req.body?.language) d.language = req.body.language;
      if (req.body?.template) d.template = String(req.body.template).slice(0, 200);
      if (typeof req.body?.volume === 'number') d.volume = req.body.volume;
      if (typeof req.body?.rate === 'number') d.rate = req.body.rate;
    });
    res.json({ status: 'success' });
  })
);

operationsRouter.post(
  '/soundbox/test',
  asyncHandler(async (req: AuthedRequest, res) => {
    const amount = Number(req.body?.amount || 499);
    const cashierName = String(req.body?.cashierName || 'PhonePe Biz Primary');
    const deviceId = req.body?.deviceId as string | undefined;
    let event: unknown;
    await db.update((store) => {
      const dev = deviceId
        ? store.soundboxDevices.find((d) => d.id === deviceId && d.userId === req.user!.id)
        : store.soundboxDevices.find((d) => d.userId === req.user!.id);
      const template = dev?.template || 'Received rupees {amount} on {cashier} via GuruPay Gateway.';
      const spokenText = template
        .replaceAll('{amount}', String(amount))
        .replaceAll('{cashier}', cashierName)
        .replaceAll('{order_id}', 'TEST');
      const now = new Date().toISOString();
      event = {
        id: generateId('sbe'),
        userId: req.user!.id,
        deviceId: dev?.id || null,
        orderId: 'TEST_VOICE',
        amount,
        cashierName,
        spokenText,
        language: dev?.language || 'hinglish',
        createdAt: now,
      };
      store.soundboxEvents.unshift(event as typeof store.soundboxEvents[0]);
      if (dev) dev.lastSpokeAt = now;
      appendLog(store, req.user!.id, 'info', 'soundbox', `SoundBox test announcement: "${spokenText}"`);
    });
    res.json({ status: 'success', event });
  })
);
