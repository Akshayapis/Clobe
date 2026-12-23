import { Router } from 'express';
import { z } from 'zod';
import { config } from '../config.js';
import { db } from '../storage/jsonStore.js';
import { appendLog } from '../adapters/upiAdapter.js';
import {
  extractBearerToken,
  requireAuth,
  sanitizeUser,
  type AuthedRequest,
} from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import {
  generateApiKey,
  generateId,
  generateToken,
  generateWebhookSecret,
  hashPassword,
  hashToken,
  verifyPassword,
} from '../utils/crypto.js';

export const authRouter = Router();

const loginSchema = z.object({
  identifier: z.string().min(3, 'Enter your mobile number or email'),
  password: z.string().min(1, 'Password is required'),
  deviceLabel: z.string().optional(),
});

const registerSchema = z.object({
  name: z.string().trim().min(3, 'Full name must be at least 3 characters'),
  companyName: z.string().trim().min(2, 'Business name is required'),
  mobile: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  referralCode: z.string().optional(),
  acceptTerms: z.boolean().refine((v) => v === true, 'Please accept the terms to continue'),
});

function setSessionCookie(res: import('express').Response, rawToken: string) {
  res.cookie('gurupay_session', rawToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.nodeEnv === 'production',
    maxAge: config.sessionTtlHours * 3600 * 1000,
    path: '/',
  });
}

authRouter.post(
  '/login',
  asyncHandler(async (req, res) => {
    const body = loginSchema.parse(req.body);
    const idNorm = body.identifier.trim().toLowerCase();
    const digits = body.identifier.replace(/\D/g, '');

    let result!: { token: string; user: ReturnType<typeof sanitizeUser> };
    await db.update((store) => {
      const user = store.users.find(
        (u) => u.email.toLowerCase() === idNorm || (digits.length === 10 && u.mobile === digits)
      );
      if (!user || !verifyPassword(body.password, user.passwordHash, user.passwordSalt)) {
        const err = new Error('Invalid mobile/email or password');
        (err as Error & { statusCode?: number }).statusCode = 401;
        throw err;
      }

      const rawToken = generateToken(32);
      const now = Date.now();
      store.sessions.unshift({
        id: generateId('ses'),
        tokenHash: hashToken(rawToken),
        userId: user.id,
        deviceLabel: body.deviceLabel || (req.headers['user-agent'] || 'Web Browser').slice(0, 64),
        ip: (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.socket.remoteAddress || 'local',
        createdAt: new Date(now).toISOString(),
        expiresAt: new Date(now + config.sessionTtlHours * 3600 * 1000).toISOString(),
        lastActiveAt: new Date(now).toISOString(),
      });
      if (store.sessions.length > 100) store.sessions = store.sessions.slice(0, 100);

      appendLog(store, user.id, 'info', 'auth', `Signed in from ${req.socket.remoteAddress || 'web'}`);
      result = { token: rawToken, user: sanitizeUser(user) };
    }).catch((err: Error & { statusCode?: number }) => {
      res.status(err.statusCode || 500).json({ status: 'error', message: err.message });
    });

    if (result) {
      setSessionCookie(res, result.token);
      res.json({ status: 'success', token: result.token, user: result.user });
    }
  })
);

authRouter.post(
  '/register',
  asyncHandler(async (req, res) => {
    const body = registerSchema.parse(req.body);
    let result!: { token: string; user: ReturnType<typeof sanitizeUser> };

    await db.update((store) => {
      const exists = store.users.find(
        (u) => u.email.toLowerCase() === body.email.toLowerCase() || u.mobile === body.mobile
      );
      if (exists) {
        const err = new Error('An account with this mobile number or email already exists');
        (err as Error & { statusCode?: number }).statusCode = 409;
        throw err;
      }

      const { hash, salt } = hashPassword(body.password);
      const userId = generateId('usr');
      const now = new Date().toISOString();
      const referralCode = (body.name.replace(/[^A-Za-z]/g, '').slice(0, 5) || 'GURU').toUpperCase() + body.mobile.slice(-4);

      const newUser = {
        id: userId,
        name: body.name,
        companyName: body.companyName,
        mobile: body.mobile,
        email: body.email.toLowerCase(),
        passwordHash: hash,
        passwordSalt: salt,
        role: 'owner' as const,
        planId: 'basic' as const,
        subscriptionStatus: 'none' as const,
        subscriptionBilling: 'monthly' as const,
        subscriptionRenewAt: null,
        apiKey: generateApiKey(false),
        sandboxApiKey: generateApiKey(true),
        apiMode: 'sandbox' as const,
        apiRequestsUsed: 0,
        apiAddonCredits: 0,
        walletBalance: 0,
        referralCode,
        referredBy: body.referralCode?.trim().toUpperCase() || null,
        primaryWebhookUrl: `http://127.0.0.1:${config.port}/api/internal/webhook-sink`,
        webhookSecret: generateWebhookSecret(),
        webhookSigningEnabled: true,
        routingMode: 'round_robin' as const,
        clashAvoidanceEnabled: true,
        paymentWindowMinutes: 10,
        twoFactorEnabled: false,
        themePreference: 'light' as const,
        branding: {
          companyName: body.companyName,
          logoUrl: '/assets/guru-logo.png',
          logoSize: 'medium' as const,
          themeColor: '#0282AD',
          themePreset: 'cyan' as const,
          supportNumber: `+91 ${body.mobile}`,
          footerNote: 'Secured by GuruPay Gateway',
          showUpiApps: true,
          showQrCode: true,
          hideGuruPayBranding: false,
          enabledIntentApps: ['Paytm', 'PhonePe', 'GPay', 'MobiKwik'],
        },
        notifications: {
          telegramEnabled: false,
          telegramBotToken: '',
          telegramChatId: '',
          emailAlerts: true,
          expiryWarnings: true,
          soundboxAutoAnnounce: true,
        },
        createdAt: now,
        updatedAt: now,
      };

      store.users.push(newUser);
      store.meta.roundRobinCursor[userId] = 0;

      if (newUser.referredBy) {
        const referrer = store.users.find((u) => u.referralCode === newUser.referredBy);
        if (referrer) {
          store.referrals.unshift({
            id: generateId('ref'),
            referrerUserId: referrer.id,
            referredName: newUser.companyName,
            referredMobileMasked: `${newUser.mobile.slice(0, 2)}••••${newUser.mobile.slice(-2)}`,
            planName: 'Basic (Signed Up)',
            commissionAmount: 25,
            status: 'pending',
            createdAt: now,
          });
        }
      }

      const rawToken = generateToken(32);
      store.sessions.unshift({
        id: generateId('ses'),
        tokenHash: hashToken(rawToken),
        userId,
        deviceLabel: (req.headers['user-agent'] || 'Web Browser').slice(0, 64),
        ip: req.socket.remoteAddress || 'local',
        createdAt: now,
        expiresAt: new Date(Date.now() + config.sessionTtlHours * 3600 * 1000).toISOString(),
        lastActiveAt: now,
      });

      appendLog(store, userId, 'success', 'auth', `New merchant account registered: ${newUser.companyName}`);
      result = { token: rawToken, user: sanitizeUser(newUser) };
    }).catch((err: Error & { statusCode?: number }) => {
      res.status(err.statusCode || 500).json({ status: 'error', message: err.message });
    });

    if (result) {
      setSessionCookie(res, result.token);
      res.status(201).json({ status: 'success', token: result.token, user: result.user });
    }
  })
);

authRouter.post(
  '/logout',
  asyncHandler(async (req, res) => {
    const token = extractBearerToken(req);
    if (token) {
      const hash = hashToken(token);
      await db.update((store) => {
        store.sessions = store.sessions.filter((s) => s.tokenHash !== hash);
      });
    }
    res.clearCookie('gurupay_session', { path: '/' });
    res.json({ status: 'success', message: 'Signed out' });
  })
);

authRouter.get('/me', requireAuth, (req: AuthedRequest, res) => {
  const store = db.read();
  const user = req.user!;
  const plan = store.plans.find((p) => p.id === user.planId) || store.plans[0];
  res.json({
    status: 'success',
    user: sanitizeUser(user),
    plan,
    demoAccountsHint: {
      activeMerchantEmail: config.seedMerchant.email,
      freeMerchantEmail: config.seedFreeMerchant.email,
    },
  });
});

// Returns non-sensitive demo sign-in identifiers so the Login page quick-fill works cleanly
authRouter.get('/demo-info', (_req, res) => {
  res.json({
    status: 'success',
    activeAccount: {
      label: 'Akshay (Active Business Plan)',
      identifier: config.seedMerchant.email,
      mobile: config.seedMerchant.mobile,
      password: config.seedMerchant.password,
    },
    freeAccount: {
      label: 'Demo Free User (Subscription Required Gate)',
      identifier: config.seedFreeMerchant.email,
      mobile: config.seedFreeMerchant.mobile,
      password: config.seedFreeMerchant.password,
    },
  });
});
