import { Router } from 'express';
import { z } from 'zod';
import { db } from '../storage/jsonStore.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { executeLocalRecharge } from '../adapters/rechargeAdapter.js';
import { appendLog } from '../adapters/upiAdapter.js';
import { generateId } from '../utils/crypto.js';

export const rechargeRouter = Router();
rechargeRouter.use(requireAuth);

rechargeRouter.get('/catalog', (req: AuthedRequest, res) => {
  const store = db.read();
  res.json({
    status: 'success',
    walletBalance: req.user!.walletBalance,
    operators: store.rechargeOperators,
    plans: store.rechargePlans,
  });
});

rechargeRouter.get('/history', (req: AuthedRequest, res) => {
  const store = db.read();
  const service = String(req.query.service || 'all').toLowerCase();
  const search = String(req.query.search || '').trim().toLowerCase();
  let list = store.rechargeOrders.filter((r) => r.userId === req.user!.id);
  if (service !== 'all') list = list.filter((r) => r.service === service);
  if (search) {
    list = list.filter(
      (r) =>
        r.targetNumber.toLowerCase().includes(search) ||
        r.operatorName.toLowerCase().includes(search) ||
        r.operatorRef.toLowerCase().includes(search)
    );
  }
  res.json({ status: 'success', orders: list, walletBalance: req.user!.walletBalance });
});

const rechargeSchema = z.object({
  operatorId: z.string(),
  targetNumber: z.string().trim().min(5).max(24),
  amount: z.number().min(10).max(50_000),
  paymentSource: z.enum(['wallet', 'upi']).default('wallet'),
});

rechargeRouter.post(
  '/execute',
  asyncHandler(async (req: AuthedRequest, res) => {
    const body = rechargeSchema.parse(req.body);
    let result!: { order: unknown; walletBalance: number; message: string };

    await db.update((store) => {
      const operator = store.rechargeOperators.find((o) => o.id === body.operatorId);
      if (!operator) {
        const err = new Error('Selected operator not found.');
        (err as Error & { statusCode?: number }).statusCode = 400;
        throw err;
      }

      const user = store.users.find((u) => u.id === req.user!.id)!;
      const exec = executeLocalRecharge(operator, body.targetNumber, body.amount);

      if (body.paymentSource === 'wallet') {
        if (user.walletBalance < exec.netDebited) {
          const err = new Error(`Insufficient wallet balance. Need ₹${exec.netDebited.toFixed(2)} (after ₹${exec.commission.toFixed(2)} commission).`);
          (err as Error & { statusCode?: number }).statusCode = 400;
          throw err;
        }
        user.walletBalance = Number((user.walletBalance - exec.netDebited).toFixed(2));
        store.walletTransactions.unshift({
          id: generateId('wtx'),
          userId: user.id,
          type: 'debit',
          category: 'recharge',
          amount: exec.netDebited,
          balanceAfter: user.walletBalance,
          description: `GuruRecharge ${operator.name} ₹${body.amount} (${body.targetNumber}) · Comm ₹${exec.commission}`,
          reference: exec.operatorRef,
          status: 'completed',
          createdAt: new Date().toISOString(),
        });
      }

      const order = {
        id: generateId('rch'),
        userId: user.id,
        service: operator.service,
        operatorId: operator.id,
        operatorName: operator.name,
        targetNumber: body.targetNumber,
        amount: body.amount,
        commission: exec.commission,
        netDebited: exec.netDebited,
        paymentSource: body.paymentSource,
        status: exec.status,
        operatorRef: exec.operatorRef,
        createdAt: new Date().toISOString(),
      };
      store.rechargeOrders.unshift(order);
      appendLog(store, user.id, 'success', 'recharge', exec.message, { ref: exec.operatorRef, commission: exec.commission });
      result = { order, walletBalance: user.walletBalance, message: exec.message };
    }).catch((err: Error & { statusCode?: number }) => {
      res.status(err.statusCode || 500).json({ status: 'error', message: err.message });
    });

    if (!res.headersSent) res.status(201).json({ status: 'success', ...result });
  })
);
