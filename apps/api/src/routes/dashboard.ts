import { Router } from 'express';
import { db } from '../storage/jsonStore.js';
import { requireAuth, sanitizeUser, type AuthedRequest } from '../middleware/auth.js';

export const dashboardRouter = Router();
dashboardRouter.use(requireAuth);

dashboardRouter.get('/summary', (req: AuthedRequest, res) => {
  const store = db.read();
  const user = req.user!;
  const days = Math.min(90, Math.max(7, Number(req.query.days || 14)));
  const orders = store.orders.filter((o) => o.userId === user.id);
  const cashiers = store.connectedCashiers.filter((c) => c.userId === user.id);
  const plan = store.plans.find((p) => p.id === user.planId) || store.plans[0];

  const todayKey = new Date().toISOString().slice(0, 10);
  const successOrders = orders.filter((o) => o.status === 'Success');
  const pendingOrders = orders.filter((o) => o.status === 'Pending');
  const failedOrders = orders.filter((o) => o.status === 'Failed' || o.status === 'Timeout');

  const totalVolume = successOrders.reduce((sum, o) => sum + o.amount, 0);
  const todayVolume = successOrders
    .filter((o) => (o.paidAt || o.createdAt).startsWith(todayKey))
    .reduce((sum, o) => sum + o.amount, 0);

  const finalized = successOrders.length + failedOrders.length;
  const successRate = finalized > 0 ? Number(((successOrders.length / finalized) * 100).toFixed(1)) : 100;

  // Build daily chart series
  const series: Array<{ date: string; label: string; volume: number; count: number; successCount: number }> = [];
  for (let i = days - 1; i >= 0; i--) {
    const dt = new Date(Date.now() - i * 86_400_000);
    const key = dt.toISOString().slice(0, 10);
    const dayOrders = orders.filter((o) => o.createdAt.startsWith(key));
    const daySuccess = dayOrders.filter((o) => o.status === 'Success');
    series.push({
      date: key,
      label: dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
      volume: Number(daySuccess.reduce((s, o) => s + o.amount, 0).toFixed(2)),
      count: dayOrders.length,
      successCount: daySuccess.length,
    });
  }

  const cashierDistribution = cashiers.map((c) => {
    const cat = store.cashierCatalog.find((x) => x.id === c.providerId);
    return {
      id: c.id,
      name: c.displayName,
      providerId: c.providerId,
      color: cat?.color || '#0282AD',
      todayCollected: c.todayCollected,
      totalCollected: c.totalCollected,
      dailyLimit: c.dailyLimit,
      isActive: c.isActive,
      isPrimary: c.isPrimary,
      status: c.status,
    };
  });

  const expiringSoon = cashiers.filter(
    (c) => new Date(c.sessionExpiresAt).getTime() - Date.now() < 48 * 3_600_000
  );

  res.json({
    status: 'success',
    user: sanitizeUser(user),
    plan,
    kpis: {
      todayVolume: Number(todayVolume.toFixed(2)),
      totalVolume: Number(totalVolume.toFixed(2)),
      successRate,
      totalOrders: orders.length,
      successOrders: successOrders.length,
      pendingOrders: pendingOrders.length,
      activeCashiers: cashiers.filter((c) => c.isActive).length,
      totalCashiers: cashiers.length,
      walletBalance: user.walletBalance,
      apiRequestsUsed: user.apiRequestsUsed,
      apiRequestsFree: plan.apiRequestsFree,
      apiAddonCredits: user.apiAddonCredits,
      expiringCashiers: expiringSoon.length,
    },
    series,
    cashierDistribution,
    recentOrders: orders.slice(0, 8),
    recentLogs: store.logs.filter((l) => l.userId === user.id).slice(0, 6),
    notifications: [
      ...expiringSoon.map((c) => ({
        id: `exp_${c.id}`,
        type: 'warn',
        title: `${c.displayName} session expiring soon`,
        message: 'Refresh OTP or token to keep Smart Route uninterrupted.',
        link: '/cashiers',
      })),
      ...(pendingOrders.length > 0
        ? [
            {
              id: 'pend_orders',
              type: 'info',
              title: `${pendingOrders.length} pending order${pendingOrders.length > 1 ? 's' : ''}`,
              message: 'Awaiting UPI verification or sandbox confirmation.',
              link: '/transactions',
            },
          ]
        : []),
    ],
  });
});
