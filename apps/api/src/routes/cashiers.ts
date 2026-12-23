import { Router } from 'express';
import { z } from 'zod';
import { db } from '../storage/jsonStore.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import {
  appendLog,
  getProviderDefaultVpa,
  selectSmartRouteCashier,
} from '../adapters/upiAdapter.js';
import {
  generateId,
  generateOtp,
  hashPassword,
  maskSecret,
  verifyPassword,
} from '../utils/crypto.js';
import type { CashierProviderId } from '../types.js';

export const cashiersRouter = Router();
cashiersRouter.use(requireAuth);

cashiersRouter.get('/', (req: AuthedRequest, res) => {
  const store = db.read();
  const user = req.user!;
  const connected = store.connectedCashiers.filter((c) => c.userId === user.id);
  const plan = store.plans.find((p) => p.id === user.planId) || store.plans[0];

  res.json({
    status: 'success',
    catalog: store.cashierCatalog,
    connected,
    routing: {
      mode: user.routingMode,
      clashAvoidanceEnabled: user.clashAvoidanceEnabled,
      paymentWindowMinutes: user.paymentWindowMinutes,
    },
    limits: {
      planName: plan.name,
      differentMerchantsLimit: plan.differentMerchantsLimit,
      sameMerchantLimit: plan.sameMerchantLimit,
      connectedDifferent: new Set(connected.map((c) => c.providerId)).size,
      connectedTotal: connected.length,
    },
  });
});

const sendOtpSchema = z.object({
  providerId: z.string(),
  mobile: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'),
});

cashiersRouter.post(
  '/send-otp',
  asyncHandler(async (req: AuthedRequest, res) => {
    const body = sendOtpSchema.parse(req.body);
    const user = req.user!;
    const otp = generateOtp();
    const { hash, salt } = hashPassword(otp);
    const challengeId = generateId('otp');
    const now = Date.now();

    await db.update((store) => {
      const cat = store.cashierCatalog.find((c) => c.id === body.providerId);
      if (!cat) {
        const err = new Error('Unsupported cashier provider');
        (err as Error & { statusCode?: number }).statusCode = 400;
        throw err;
      }

      store.otpChallenges.push({
        id: challengeId,
        userId: user.id,
        providerId: cat.id,
        mobile: body.mobile,
        otpHash: hash,
        otpSalt: salt,
        demoCode: otp,
        verified: false,
        expiresAt: new Date(now + 10 * 60_000).toISOString(),
        createdAt: new Date(now).toISOString(),
      });

      appendLog(
        store,
        user.id,
        'info',
        'cashier',
        `OTP challenge issued for ${cat.name} (${body.mobile.slice(0, 2)}••••${body.mobile.slice(-2)}) via local sandbox adapter`,
        { providerId: cat.id, challengeId }
      );
    }).catch((err: Error & { statusCode?: number }) => {
      res.status(err.statusCode || 500).json({ status: 'error', message: err.message });
    });

    if (!res.headersSent) {
      res.json({
        status: 'success',
        challengeId,
        demoOtp: otp,
        message: `OTP sent via local adapter. Demo OTP: ${otp}`,
      });
    }
  })
);

const connectSchema = z.object({
  providerId: z.string(),
  displayName: z.string().trim().min(2).max(60),
  mobile: z.string().optional().default('9876543210'),
  upiId: z.string().trim().min(3).max(80).optional(),
  merchantId: z.string().trim().max(80).optional(),
  secretOrToken: z.string().trim().max(180).optional(),
  email: z.string().trim().max(120).optional(),
  bankName: z.string().trim().max(60).optional(),
  otpChallengeId: z.string().optional(),
  otpCode: z.string().optional(),
  dailyLimit: z.number().min(1000).max(50_000_000).optional().default(150000),
  priority: z.number().int().min(1).max(100).optional(),
  weight: z.number().int().min(1).max(100).optional().default(25),
  isPrimary: z.boolean().optional().default(false),
  telegramAlerts: z.boolean().optional().default(true),
});

cashiersRouter.post(
  '/connect',
  asyncHandler(async (req: AuthedRequest, res) => {
    const body = connectSchema.parse(req.body);
    const user = req.user!;
    let createdCashier: unknown;

    await db.update((store) => {
      const cat = store.cashierCatalog.find((c) => c.id === body.providerId);
      if (!cat) {
        const err = new Error('Unsupported cashier provider');
        (err as Error & { statusCode?: number }).statusCode = 400;
        throw err;
      }

      if (cat.supportsOtp && body.otpChallengeId) {
        const challenge = store.otpChallenges.find(
          (ch) => ch.id === body.otpChallengeId && ch.userId === user.id && ch.providerId === cat.id
        );
        if (!challenge) {
          const err = new Error('OTP challenge not found. Please request a new OTP.');
          (err as Error & { statusCode?: number }).statusCode = 400;
          throw err;
        }
        if (new Date(challenge.expiresAt).getTime() < Date.now()) {
          const err = new Error('OTP expired. Please request a new OTP.');
          (err as Error & { statusCode?: number }).statusCode = 400;
          throw err;
        }
        if (!body.otpCode || !verifyPassword(body.otpCode.trim(), challenge.otpHash, challenge.otpSalt)) {
          const err = new Error('Invalid OTP code.');
          (err as Error & { statusCode?: number }).statusCode = 400;
          throw err;
        }
        challenge.verified = true;
      }

      const existing = store.connectedCashiers.filter((c) => c.userId === user.id);
      if (body.isPrimary) {
        existing.forEach((c) => (c.isPrimary = false));
      }

      const cleanMobile = (body.mobile || '9876543210').replace(/\D/g, '').slice(-10) || '9876543210';
      const upiId = body.upiId?.includes('@')
        ? body.upiId
        : getProviderDefaultVpa(cat.id as CashierProviderId, cleanMobile, store);

      const now = Date.now();
      const cashier = {
        id: generateId('csh'),
        userId: user.id,
        providerId: cat.id,
        displayName: body.displayName,
        mobile: cleanMobile,
        upiId,
        merchantId: body.merchantId || `${cat.shortName.replace(/\W/g, '').toUpperCase().slice(0, 4)}${now.toString().slice(-6)}`,
        credentialMasked: body.secretOrToken
          ? maskSecret(body.secretOrToken, 4)
          : cat.authMethod === 'direct_vpa'
            ? `vpa_verified••••${upiId.slice(-4)}`
            : `sess_ok••••${cleanMobile.slice(-4)}`,
        authMethod: cat.authMethod,
        status: 'connected' as const,
        isActive: true,
        isPrimary: body.isPrimary || existing.length === 0,
        priority: body.priority || existing.length + 1,
        weight: body.weight,
        dailyLimit: body.dailyLimit,
        todayCollected: 0,
        todayOrderCount: 0,
        totalCollected: 0,
        successRate: 100,
        telegramAlerts: body.telegramAlerts,
        sessionExpiresAt: new Date(now + 30 * 86_400_000).toISOString(),
        lastVerifiedAt: new Date(now).toISOString(),
        createdAt: new Date(now).toISOString(),
      };

      store.connectedCashiers.push(cashier);
      appendLog(
        store,
        user.id,
        'success',
        'cashier',
        `Connected ${cat.name} cashier "${cashier.displayName}" (${cashier.upiId})`,
        { cashierId: cashier.id, providerId: cat.id }
      );
      createdCashier = cashier;
    }).catch((err: Error & { statusCode?: number }) => {
      res.status(err.statusCode || 500).json({ status: 'error', message: err.message });
    });

    if (!res.headersSent) {
      res.status(201).json({ status: 'success', cashier: createdCashier });
    }
  })
);

const updateCashierSchema = z.object({
  displayName: z.string().trim().min(2).max(60).optional(),
  isActive: z.boolean().optional(),
  isPrimary: z.boolean().optional(),
  priority: z.number().int().min(1).max(100).optional(),
  weight: z.number().int().min(1).max(100).optional(),
  dailyLimit: z.number().min(1000).max(50_000_000).optional(),
  telegramAlerts: z.boolean().optional(),
  upiId: z.string().trim().optional(),
});

cashiersRouter.patch(
  '/:id',
  asyncHandler(async (req: AuthedRequest, res) => {
    const body = updateCashierSchema.parse(req.body);
    const user = req.user!;
    let updated: unknown;

    await db.update((store) => {
      const cashier = store.connectedCashiers.find((c) => c.id === req.params.id && c.userId === user.id);
      if (!cashier) {
        const err = new Error('Cashier not found');
        (err as Error & { statusCode?: number }).statusCode = 404;
        throw err;
      }

      if (body.isPrimary) {
        store.connectedCashiers
          .filter((c) => c.userId === user.id)
          .forEach((c) => (c.isPrimary = false));
        cashier.isPrimary = true;
      }
      if (body.displayName !== undefined) cashier.displayName = body.displayName;
      if (body.isActive !== undefined) {
        cashier.isActive = body.isActive;
        cashier.status = body.isActive ? 'connected' : 'paused';
      }
      if (body.priority !== undefined) cashier.priority = body.priority;
      if (body.weight !== undefined) cashier.weight = body.weight;
      if (body.dailyLimit !== undefined) cashier.dailyLimit = body.dailyLimit;
      if (body.telegramAlerts !== undefined) cashier.telegramAlerts = body.telegramAlerts;
      if (body.upiId !== undefined && body.upiId.includes('@')) cashier.upiId = body.upiId;

      appendLog(store, user.id, 'info', 'cashier', `Updated cashier ${cashier.displayName}`, {
        cashierId: cashier.id,
        isActive: cashier.isActive,
        isPrimary: cashier.isPrimary,
      });
      updated = cashier;
    }).catch((err: Error & { statusCode?: number }) => {
      res.status(err.statusCode || 500).json({ status: 'error', message: err.message });
    });

    if (!res.headersSent) res.json({ status: 'success', cashier: updated });
  })
);

cashiersRouter.post(
  '/:id/refresh',
  asyncHandler(async (req: AuthedRequest, res) => {
    const user = req.user!;
    let updated: unknown;
    await db.update((store) => {
      const cashier = store.connectedCashiers.find((c) => c.id === req.params.id && c.userId === user.id);
      if (!cashier) {
        const err = new Error('Cashier not found');
        (err as Error & { statusCode?: number }).statusCode = 404;
        throw err;
      }
      const now = Date.now();
      cashier.status = cashier.isActive ? 'connected' : 'paused';
      cashier.lastVerifiedAt = new Date(now).toISOString();
      cashier.sessionExpiresAt = new Date(now + 30 * 86_400_000).toISOString();
      appendLog(store, user.id, 'success', 'cashier', `Session refreshed & verified for ${cashier.displayName}`);
      updated = cashier;
    }).catch((err: Error & { statusCode?: number }) => {
      res.status(err.statusCode || 500).json({ status: 'error', message: err.message });
    });

    if (!res.headersSent) res.json({ status: 'success', cashier: updated, message: 'Cashier session verified & extended by 30 days.' });
  })
);

cashiersRouter.delete(
  '/:id',
  asyncHandler(async (req: AuthedRequest, res) => {
    const user = req.user!;
    await db.update((store) => {
      const idx = store.connectedCashiers.findIndex((c) => c.id === req.params.id && c.userId === user.id);
      if (idx === -1) {
        const err = new Error('Cashier not found');
        (err as Error & { statusCode?: number }).statusCode = 404;
        throw err;
      }
      const [removed] = store.connectedCashiers.splice(idx, 1);
      if (removed.isPrimary) {
        const next = store.connectedCashiers.find((c) => c.userId === user.id && c.isActive);
        if (next) next.isPrimary = true;
      }
      appendLog(store, user.id, 'warn', 'cashier', `Disconnected cashier ${removed.displayName}`);
    }).catch((err: Error & { statusCode?: number }) => {
      res.status(err.statusCode || 500).json({ status: 'error', message: err.message });
    });

    if (!res.headersSent) res.json({ status: 'success', message: 'Cashier disconnected.' });
  })
);

const routingSettingsSchema = z.object({
  routingMode: z.enum(['round_robin', 'least_load', 'priority', 'failover']),
  clashAvoidanceEnabled: z.boolean(),
  paymentWindowMinutes: z.number().int().min(2).max(60),
});

cashiersRouter.put(
  '/routing',
  asyncHandler(async (req: AuthedRequest, res) => {
    const body = routingSettingsSchema.parse(req.body);
    const user = req.user!;
    await db.update((store) => {
      const liveUser = store.users.find((u) => u.id === user.id)!;
      liveUser.routingMode = body.routingMode;
      liveUser.clashAvoidanceEnabled = body.clashAvoidanceEnabled;
      liveUser.paymentWindowMinutes = body.paymentWindowMinutes;
      liveUser.updatedAt = new Date().toISOString();
      appendLog(store, user.id, 'info', 'routing', `Smart Route policy updated to ${body.routingMode}`);
    });
    res.json({ status: 'success', routing: body });
  })
);

cashiersRouter.post(
  '/simulate-route',
  asyncHandler(async (req: AuthedRequest, res) => {
    const amount = Number(req.body?.amount || 499);
    if (!Number.isFinite(amount) || amount <= 0) {
      res.status(400).json({ status: 'error', message: 'Enter a valid amount' });
      return;
    }
    const store = db.read();
    const user = req.user!;
    const selection = selectSmartRouteCashier(store, user, amount);
    res.json({
      status: 'success',
      selectedCashier: selection.cashier,
      requestedAmount: amount,
      routedAmount: selection.routedAmount,
      reason: selection.reason,
    });
  })
);
