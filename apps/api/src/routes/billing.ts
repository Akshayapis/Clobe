import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../storage/jsonStore.js';
import { requireAuth, sanitizeUser, type AuthedRequest } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { appendLog } from '../adapters/upiAdapter.js';
import { generateId } from '../utils/crypto.js';
import type { PlanId } from '../types.js';

export const billingRouter = Router();
billingRouter.use(requireAuth);

// ── Wallet ──
billingRouter.get('/wallet', (req: AuthedRequest, res) => {
  const store = db.read();
  const user = req.user!;
  const plan = store.plans.find((p) => p.id === user.planId) || store.plans[0];
  res.json({
    status: 'success',
    balance: user.walletBalance,
    apiAddonCredits: user.apiAddonCredits,
    addonCreditCost: plan.addonCreditCost,
    transactions: store.walletTransactions.filter((t) => t.userId === user.id),
  });
});

billingRouter.post(
  '/wallet/topup',
  asyncHandler(async (req: AuthedRequest, res) => {
    const amount = Number(req.body?.amount || 0);
    if (!Number.isFinite(amount) || amount < 10 || amount > 500_000) {
      res.status(400).json({ status: 'error', message: 'Top-up amount must be between ₹10 and ₹5,00,000' });
      return;
    }

    let balance = 0;
    await db.update((store) => {
      const user = store.users.find((u) => u.id === req.user!.id)!;
      user.walletBalance = Number((user.walletBalance + amount).toFixed(2));
      balance = user.walletBalance;
      store.walletTransactions.unshift({
        id: generateId('wtx'),
        userId: user.id,
        type: 'credit',
        category: 'topup',
        amount: Number(amount.toFixed(2)),
        balanceAfter: balance,
        description: 'Instant demo UPI wallet top-up',
        reference: `TOPUP-${Date.now().toString().slice(-6)}`,
        status: 'completed',
        createdAt: new Date().toISOString(),
      });
      appendLog(store, user.id, 'success', 'wallet', `Wallet topped up by ₹${amount.toFixed(2)}`);
    });
    res.json({ status: 'success', balance });
  })
);

billingRouter.post(
  '/wallet/withdraw',
  asyncHandler(async (req: AuthedRequest, res) => {
    const schema = z.object({
      amount: z.number().min(100).max(500_000),
      upiId: z.string().trim().min(5).refine((v) => v.includes('@'), 'Enter a valid UPI ID'),
    });
    const body = schema.parse(req.body);
    let balance = 0;

    await db.update((store) => {
      const user = store.users.find((u) => u.id === req.user!.id)!;
      if (user.walletBalance < body.amount) {
        const err = new Error('Insufficient wallet balance');
        (err as Error & { statusCode?: number }).statusCode = 400;
        throw err;
      }
      user.walletBalance = Number((user.walletBalance - body.amount).toFixed(2));
      balance = user.walletBalance;
      store.walletTransactions.unshift({
        id: generateId('wtx'),
        userId: user.id,
        type: 'debit',
        category: 'withdrawal',
        amount: Number(body.amount.toFixed(2)),
        balanceAfter: balance,
        description: `Payout withdrawal to ${body.upiId}`,
        reference: `WDL-${Date.now().toString().slice(-6)}`,
        status: 'completed',
        createdAt: new Date().toISOString(),
      });
      appendLog(store, user.id, 'info', 'wallet', `Withdrawal ₹${body.amount.toFixed(2)} sent to ${body.upiId}`);
    }).catch((err: Error & { statusCode?: number }) => {
      res.status(err.statusCode || 500).json({ status: 'error', message: err.message });
    });

    if (!res.headersSent) res.json({ status: 'success', balance });
  })
);

billingRouter.post(
  '/wallet/buy-credits',
  asyncHandler(async (req: AuthedRequest, res) => {
    const credits = Math.floor(Number(req.body?.credits || 0));
    if (credits < 100 || credits > 100_000) {
      res.status(400).json({ status: 'error', message: 'Purchase between 100 and 100,000 API credits.' });
      return;
    }

    let result!: { balance: number; apiAddonCredits: number; totalCost: number };
    await db.update((store) => {
      const user = store.users.find((u) => u.id === req.user!.id)!;
      const plan = store.plans.find((p) => p.id === user.planId) || store.plans[0];
      const totalCost = Number((credits * plan.addonCreditCost).toFixed(2));
      if (user.walletBalance < totalCost) {
        const err = new Error(`Insufficient wallet balance. Need ₹${totalCost.toFixed(2)}.`);
        (err as Error & { statusCode?: number }).statusCode = 400;
        throw err;
      }
      user.walletBalance = Number((user.walletBalance - totalCost).toFixed(2));
      user.apiAddonCredits += credits;
      store.walletTransactions.unshift({
        id: generateId('wtx'),
        userId: user.id,
        type: 'debit',
        category: 'addon_credits',
        amount: totalCost,
        balanceAfter: user.walletBalance,
        description: `Purchased ${credits.toLocaleString('en-IN')} API add-on credits @ ₹${plan.addonCreditCost}`,
        reference: `CRD-${Date.now().toString().slice(-6)}`,
        status: 'completed',
        createdAt: new Date().toISOString(),
      });
      appendLog(store, user.id, 'success', 'wallet', `Added ${credits} API credits (₹${totalCost})`);
      result = { balance: user.walletBalance, apiAddonCredits: user.apiAddonCredits, totalCost };
    }).catch((err: Error & { statusCode?: number }) => {
      res.status(err.statusCode || 500).json({ status: 'error', message: err.message });
    });

    if (!res.headersSent) res.json({ status: 'success', ...result });
  })
);

// ── Subscription Plans ──
billingRouter.get('/subscriptions', (req: AuthedRequest, res) => {
  const store = db.read();
  const user = req.user!;
  const currentPlan = store.plans.find((p) => p.id === user.planId) || store.plans[0];
  const connected = store.connectedCashiers.filter((c) => c.userId === user.id);

  res.json({
    status: 'success',
    plans: store.plans,
    cashierCatalog: store.cashierCatalog,
    currentPlan,
    subscriptionStatus: user.subscriptionStatus,
    subscriptionBilling: user.subscriptionBilling,
    subscriptionRenewAt: user.subscriptionRenewAt,
    walletBalance: user.walletBalance,
    usage: {
      apiRequestsUsed: user.apiRequestsUsed,
      differentMerchantsConnected: new Set(connected.map((c) => c.providerId)).size,
      totalCashiersConnected: connected.length,
      staticPaylinksUsed: store.staticPaylinks.filter((s) => s.userId === user.id).length,
    },
    invoices: store.invoices.filter((i) => i.userId === user.id),
  });
});

billingRouter.post(
  '/subscriptions/activate',
  asyncHandler(async (req: AuthedRequest, res) => {
    const schema = z.object({
      planId: z.string(),
      billing: z.enum(['monthly', '48-month']).default('48-month'),
      paymentMethod: z.enum(['wallet', 'demo_upi']).default('demo_upi'),
    });
    const body = schema.parse(req.body);
    let result!: { user: ReturnType<typeof sanitizeUser>; invoice: unknown };

    await db.update((store) => {
      const plan = store.plans.find((p) => p.id === (body.planId as PlanId));
      if (!plan) {
        const err = new Error('Subscription plan not found');
        (err as Error & { statusCode?: number }).statusCode = 404;
        throw err;
      }
      const user = store.users.find((u) => u.id === req.user!.id)!;
      const charge = body.billing === 'monthly' ? Math.round(plan.monthlyPrice * 1.15) : plan.longTermMonthlyPrice;

      if (body.paymentMethod === 'wallet' && charge > 0) {
        if (user.walletBalance < charge) {
          const err = new Error(`Wallet balance too low (need ₹${charge}). Top up wallet or select Demo UPI.`);
          (err as Error & { statusCode?: number }).statusCode = 400;
          throw err;
        }
        user.walletBalance = Number((user.walletBalance - charge).toFixed(2));
        store.walletTransactions.unshift({
          id: generateId('wtx'),
          userId: user.id,
          type: 'debit',
          category: 'subscription',
          amount: charge,
          balanceAfter: user.walletBalance,
          description: `Subscribed to ${plan.name} (${body.billing})`,
          reference: `PLAN-${Date.now().toString().slice(-6)}`,
          status: 'completed',
          createdAt: new Date().toISOString(),
        });
      }

      const now = Date.now();
      const periodEnd = new Date(now + (body.billing === '48-month' ? 365 : 30) * 86_400_000).toISOString();
      user.planId = plan.id;
      user.subscriptionStatus = 'active';
      user.subscriptionBilling = body.billing;
      user.subscriptionRenewAt = periodEnd;
      user.updatedAt = new Date(now).toISOString();

      const invoice = {
        id: `INV_${Date.now().toString().slice(-8)}`,
        userId: user.id,
        planId: plan.id,
        planName: plan.name,
        billing: body.billing,
        amount: charge,
        status: 'active' as const,
        paymentMethod: body.paymentMethod,
        periodStart: new Date(now).toISOString(),
        periodEnd,
        createdAt: new Date(now).toISOString(),
      };
      store.invoices.unshift(invoice);
      appendLog(store, user.id, 'success', 'wallet', `Plan switched to ${plan.name} (₹${charge}/mo · ${body.billing})`);
      result = { user: sanitizeUser(user), invoice };
    }).catch((err: Error & { statusCode?: number }) => {
      res.status(err.statusCode || 500).json({ status: 'error', message: err.message });
    });

    if (!res.headersSent) res.json({ status: 'success', ...result });
  })
);

// ── Refer to Earn ──
billingRouter.get('/referrals', (req: AuthedRequest, res) => {
  const store = db.read();
  const user = req.user!;
  const items = store.referrals.filter((r) => r.referrerUserId === user.id);
  res.json({
    status: 'success',
    referralCode: user.referralCode,
    commissionRatePct: 10,
    stats: {
      totalSignups: items.length,
      claimable: Number(items.filter((i) => i.status === 'claimable').reduce((s, i) => s + i.commissionAmount, 0).toFixed(2)),
      totalClaimed: Number(items.filter((i) => i.status === 'claimed').reduce((s, i) => s + i.commissionAmount, 0).toFixed(2)),
    },
    referrals: items,
  });
});

billingRouter.post(
  '/referrals/claim',
  asyncHandler(async (req: AuthedRequest, res) => {
    let claimedAmount = 0;
    let balance = 0;
    await db.update((store) => {
      const user = store.users.find((u) => u.id === req.user!.id)!;
      const claimable = store.referrals.filter((r) => r.referrerUserId === user.id && r.status === 'claimable');
      if (claimable.length === 0) {
        const err = new Error('No claimable referral commission available.');
        (err as Error & { statusCode?: number }).statusCode = 400;
        throw err;
      }
      claimedAmount = Number(claimable.reduce((s, r) => s + r.commissionAmount, 0).toFixed(2));
      claimable.forEach((r) => (r.status = 'claimed'));
      user.walletBalance = Number((user.walletBalance + claimedAmount).toFixed(2));
      balance = user.walletBalance;
      store.walletTransactions.unshift({
        id: generateId('wtx'),
        userId: user.id,
        type: 'credit',
        category: 'referral',
        amount: claimedAmount,
        balanceAfter: balance,
        description: `Claimed referral commission (${claimable.length} merchants)`,
        reference: `REFCLM-${Date.now().toString().slice(-6)}`,
        status: 'completed',
        createdAt: new Date().toISOString(),
      });
      appendLog(store, user.id, 'success', 'wallet', `Claimed ₹${claimedAmount.toFixed(2)} referral bonus`);
    }).catch((err: Error & { statusCode?: number }) => {
      res.status(err.statusCode || 500).json({ status: 'error', message: err.message });
    });

    if (!res.headersSent) res.json({ status: 'success', claimedAmount, balance });
  })
);

// ── Spin Wheel ──
const SPIN_SEGMENTS = [
  { index: 0, label: '+100 API Credits', type: 'api_credits' as const, value: 100, color: '#0284c7' },
  { index: 1, label: '₹25 Wallet Cash', type: 'wallet' as const, value: 25, color: '#0f766e' },
  { index: 2, label: '+500 API Credits', type: 'api_credits' as const, value: 500, color: '#0369a1' },
  { index: 3, label: 'Try Again', type: 'none' as const, value: 0, color: '#475569' },
  { index: 4, label: '₹50 Wallet Cash', type: 'wallet' as const, value: 50, color: '#ea580c' },
  { index: 5, label: '+1,000 Credits', type: 'api_credits' as const, value: 1000, color: '#7c3aed' },
  { index: 6, label: '₹100 Jackpot', type: 'wallet' as const, value: 100, color: '#059669' },
  { index: 7, label: '+250 API Credits', type: 'api_credits' as const, value: 250, color: '#0891b2' },
];

billingRouter.get('/spin', (req: AuthedRequest, res) => {
  const store = db.read();
  const userId = req.user!.id;
  const history = store.spinHistory.filter((s) => s.userId === userId);
  const todayKey = new Date().toISOString().slice(0, 10);
  const spinsToday = history.filter((h) => h.createdAt.startsWith(todayKey)).length;
  res.json({
    status: 'success',
    segments: SPIN_SEGMENTS,
    spinsRemainingToday: Math.max(0, 3 - spinsToday),
    dailyLimit: 3,
    history,
  });
});

billingRouter.post(
  '/spin/roll',
  asyncHandler(async (req: AuthedRequest, res) => {
    const userId = req.user!.id;
    let responsePayload: unknown;

    await db.update((store) => {
      const todayKey = new Date().toISOString().slice(0, 10);
      const spinsToday = store.spinHistory.filter((h) => h.userId === userId && h.createdAt.startsWith(todayKey)).length;
      if (spinsToday >= 3) {
        const err = new Error('Daily spin limit (3/3) reached. Come back tomorrow!');
        (err as Error & { statusCode?: number }).statusCode = 429;
        throw err;
      }

      const pickIdx = crypto.randomInt(0, SPIN_SEGMENTS.length);
      const prize = SPIN_SEGMENTS[pickIdx];
      const user = store.users.find((u) => u.id === userId)!;

      if (prize.type === 'wallet' && prize.value > 0) {
        user.walletBalance = Number((user.walletBalance + prize.value).toFixed(2));
        store.walletTransactions.unshift({
          id: generateId('wtx'),
          userId,
          type: 'credit',
          category: 'spin_reward',
          amount: prize.value,
          balanceAfter: user.walletBalance,
          description: `Spin Wheel prize: ${prize.label}`,
          reference: `SPIN-${Date.now().toString().slice(-6)}`,
          status: 'completed',
          createdAt: new Date().toISOString(),
        });
      } else if (prize.type === 'api_credits' && prize.value > 0) {
        user.apiAddonCredits += prize.value;
      }

      const entry = {
        id: generateId('spn'),
        userId,
        prizeLabel: prize.label,
        prizeType: prize.type,
        prizeValue: prize.value,
        createdAt: new Date().toISOString(),
      };
      store.spinHistory.unshift(entry);
      appendLog(store, userId, 'success', 'wallet', `Spin Wheel landed on ${prize.label}`);
      responsePayload = {
        prize,
        entry,
        spinsRemainingToday: Math.max(0, 2 - spinsToday),
        walletBalance: user.walletBalance,
        apiAddonCredits: user.apiAddonCredits,
      };
    }).catch((err: Error & { statusCode?: number }) => {
      res.status(err.statusCode || 500).json({ status: 'error', message: err.message });
    });

    if (!res.headersSent) res.json({ status: 'success', ...(responsePayload as object) });
  })
);
