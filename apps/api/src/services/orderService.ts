import { config } from '../config.js';
import { db } from '../storage/jsonStore.js';
import type { OrderRecord, OrderStatus, User } from '../types.js';
import {
  appendLog,
  buildUpiUri,
  selectSmartRouteCashier,
  triggerSoundBoxEvent,
} from '../adapters/upiAdapter.js';
import { sendTelegramAlert } from '../adapters/telegramAdapter.js';
import { dispatchOrderWebhooks } from '../adapters/webhookAdapter.js';
import { generateId, generateToken, generateUtr } from '../utils/crypto.js';

export interface CreateOrderInput {
  user: User;
  amount: number;
  orderId: string;
  customerMobile?: string;
  customerName?: string;
  customerEmail?: string;
  remark?: string;
  successUrl?: string;
  failedUrl?: string;
  timeoutUrl?: string;
  preferredCashierId?: string | null;
  paymentLinkId?: string | null;
  staticPaylinkId?: string | null;
  source?: OrderRecord['source'];
  mode?: 'live' | 'sandbox';
  originUrl?: string;
}

export async function createOrderRecord(input: CreateOrderInput): Promise<{ order: OrderRecord; paymentUrl: string; routeReason: string }> {
  let created!: OrderRecord;
  let routeReason = '';

  await db.update((store) => {
    const duplicate = store.orders.find(
      (o) => o.userId === input.user.id && o.orderId === input.orderId
    );
    if (duplicate) {
      const err = new Error('Order ID already exists, Please provide a unique order ID');
      (err as Error & { statusCode?: number }).statusCode = 409;
      throw err;
    }

    const liveUser = store.users.find((u) => u.id === input.user.id)!;
    const { cashier, routedAmount, reason } = selectSmartRouteCashier(
      store,
      liveUser,
      input.amount,
      input.preferredCashierId
    );
    routeReason = reason;

    const vpa = cashier?.upiId || `gurupay.${liveUser.mobile.slice(-4)}@ybl`;
    const token = generateToken(24);
    const now = Date.now();
    const expiresAt = new Date(now + Math.max(2, liveUser.paymentWindowMinutes) * 60_000).toISOString();

    created = {
      id: generateId('ord'),
      token,
      userId: liveUser.id,
      orderId: input.orderId,
      amount: Number(input.amount.toFixed(2)),
      routedAmount,
      currency: 'INR',
      status: 'Pending',
      utr: '',
      customerMobile: input.customerMobile || '',
      customerName: input.customerName || 'UPI Customer',
      customerEmail: input.customerEmail || '',
      remark: input.remark || '',
      cashierId: cashier?.id || null,
      cashierProviderId: cashier?.providerId || null,
      cashierName: cashier?.displayName || 'Sandbox UPI Route',
      upiUri: buildUpiUri({
        vpa,
        payeeName: liveUser.branding.companyName || liveUser.companyName,
        amount: routedAmount,
        orderId: input.orderId,
        note: input.remark || input.orderId,
      }),
      upiVpa: vpa,
      paymentLinkId: input.paymentLinkId || null,
      staticPaylinkId: input.staticPaylinkId || null,
      successUrl: input.successUrl || '',
      failedUrl: input.failedUrl || '',
      timeoutUrl: input.timeoutUrl || '',
      source: input.source || 'api',
      mode: input.mode || liveUser.apiMode,
      expiresAt,
      paidAt: null,
      createdAt: new Date(now).toISOString(),
      updatedAt: new Date(now).toISOString(),
    };

    store.orders.unshift(created);
    if (input.source === 'api') {
      liveUser.apiRequestsUsed += 1;
    }

    appendLog(
      store,
      liveUser.id,
      'info',
      'routing',
      `Created ${created.orderId} (₹${created.amount.toFixed(2)}${created.routedAmount !== created.amount ? ` -> ₹${created.routedAmount.toFixed(2)}` : ''}) via ${created.cashierName} — ${reason}`,
      { orderId: created.orderId, cashierId: created.cashierId, source: created.source }
    );
  });

  const base = (input.originUrl || config.publicBaseUrl).replace(/\/+$/, '');
  const paymentUrl = `${base}/pay/${created.token}`;
  return { order: created, paymentUrl, routeReason };
}

export async function settleOrder(params: {
  orderTokenOrId: string;
  userId?: string;
  outcome: 'Success' | 'Failed' | 'Timeout';
  utr?: string;
  actor?: string;
}): Promise<OrderRecord> {
  let updated!: OrderRecord;
  let userSnapshot: User | undefined;

  await db.update((store) => {
    const order = store.orders.find(
      (o) =>
        (o.token === params.orderTokenOrId ||
          o.id === params.orderTokenOrId ||
          o.orderId === params.orderTokenOrId) &&
        (!params.userId || o.userId === params.userId)
    );
    if (!order) {
      const err = new Error('Order not found');
      (err as Error & { statusCode?: number }).statusCode = 404;
      throw err;
    }

    if (order.status !== 'Pending') {
      if (order.status === params.outcome) {
        updated = order;
        return;
      }
      const err = new Error(`Order is already finalized as ${order.status}`);
      (err as Error & { statusCode?: number }).statusCode = 409;
      throw err;
    }

    const now = new Date().toISOString();
    const user = store.users.find((u) => u.id === order.userId);
    userSnapshot = user;

    if (params.outcome === 'Success') {
      const candidateUtr = (params.utr || generateUtr()).trim().toUpperCase();
      if (!/^[A-Z0-9]{6,32}$/.test(candidateUtr)) {
        const err = new Error('Invalid UTR format. Expected 6-32 alphanumeric characters.');
        (err as Error & { statusCode?: number }).statusCode = 400;
        throw err;
      }

      const utrKey = `${order.userId}:${candidateUtr}`;
      const existingOrderId = store.usedUtrs[utrKey];
      if (existingOrderId && existingOrderId !== order.orderId) {
        const err = new Error(
          `Duplicate UTR detected: ${candidateUtr} was already used to settle ${existingOrderId}. One payment can never settle two orders.`
        );
        (err as Error & { statusCode?: number }).statusCode = 409;
        throw err;
      }

      store.usedUtrs[utrKey] = order.orderId;
      order.status = 'Success';
      order.utr = candidateUtr;
      order.paidAt = now;
      order.updatedAt = now;

      if (order.cashierId) {
        const cashier = store.connectedCashiers.find((c) => c.id === order.cashierId);
        if (cashier) {
          cashier.todayCollected = Number((cashier.todayCollected + order.amount).toFixed(2));
          cashier.totalCollected = Number((cashier.totalCollected + order.amount).toFixed(2));
          cashier.todayOrderCount += 1;
          cashier.lastVerifiedAt = now;
        }
      }

      if (order.paymentLinkId) {
        const link = store.paymentLinks.find((l) => l.id === order.paymentLinkId);
        if (link) {
          link.paidCount += 1;
          link.totalCollected = Number((link.totalCollected + order.amount).toFixed(2));
        }
      }

      if (order.staticPaylinkId) {
        const sl = store.staticPaylinks.find((s) => s.id === order.staticPaylinkId);
        if (sl) {
          sl.paidCount += 1;
          sl.totalCollected = Number((sl.totalCollected + order.amount).toFixed(2));
        }
      }

      if (order.source === 'wallet_topup' && user) {
        user.walletBalance = Number((user.walletBalance + order.amount).toFixed(2));
        store.walletTransactions.unshift({
          id: generateId('wtx'),
          userId: user.id,
          type: 'credit',
          category: 'topup',
          amount: order.amount,
          balanceAfter: user.walletBalance,
          description: `Wallet top-up via UPI (${order.orderId})`,
          reference: candidateUtr,
          status: 'completed',
          createdAt: now,
        });
      }

      appendLog(
        store,
        order.userId,
        'success',
        'routing',
        `Payment verified for ${order.orderId} · ₹${order.amount.toFixed(2)} · UTR ${candidateUtr}${params.actor ? ` (${params.actor})` : ''}`,
        { orderId: order.orderId, utr: candidateUtr, cashier: order.cashierName }
      );

      triggerSoundBoxEvent(store, order);
    } else {
      order.status = params.outcome as OrderStatus;
      order.updatedAt = now;
      appendLog(
        store,
        order.userId,
        params.outcome === 'Timeout' ? 'warn' : 'error',
        'routing',
        `Order ${order.orderId} marked ${params.outcome}`,
        { orderId: order.orderId }
      );
    }

    updated = order;
  });

  // Trigger webhook & Telegram asynchronously after atomic commit
  const eventName =
    updated.status === 'Success'
      ? 'payment.success'
      : updated.status === 'Timeout'
        ? 'payment.timeout'
        : 'payment.failed';

  await dispatchOrderWebhooks(updated, eventName);

  if (updated.status === 'Success' && userSnapshot) {
    await db.update((store) => {
      const liveUser = store.users.find((u) => u.id === userSnapshot!.id);
      if (liveUser) {
        void sendTelegramAlert(
          store,
          liveUser,
          `Payment Received: ₹${updated.amount.toFixed(2)} | Order: ${updated.orderId} | UTR: ${updated.utr} | Cashier: ${updated.cashierName}`,
          { orderId: updated.orderId }
        );
      }
    });
  }

  return updated;
}

export async function refundOrder(userId: string, orderIdOrInternalId: string, reason: string): Promise<OrderRecord> {
  let refunded!: OrderRecord;
  await db.update((store) => {
    const order = store.orders.find(
      (o) => (o.id === orderIdOrInternalId || o.orderId === orderIdOrInternalId) && o.userId === userId
    );
    if (!order) {
      const err = new Error('Order not found');
      (err as Error & { statusCode?: number }).statusCode = 404;
      throw err;
    }
    if (order.status !== 'Success') {
      const err = new Error('Only Successful orders can be refunded.');
      (err as Error & { statusCode?: number }).statusCode = 400;
      throw err;
    }
    const now = new Date().toISOString();
    order.status = 'Refunded';
    order.refundReason = reason || 'Merchant issued refund';
    order.refundedAt = now;
    order.updatedAt = now;

    appendLog(store, userId, 'warn', 'routing', `Refund processed for ${order.orderId} (₹${order.amount.toFixed(2)}) — ${order.refundReason}`, {
      orderId: order.orderId,
    });
    refunded = order;
  });

  await dispatchOrderWebhooks(refunded, 'refund.processed');
  return refunded;
}
