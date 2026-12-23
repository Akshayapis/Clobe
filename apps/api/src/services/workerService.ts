import { db } from '../storage/jsonStore.js';
import { appendLog } from '../adapters/upiAdapter.js';
import { dispatchOrderWebhooks } from '../adapters/webhookAdapter.js';
import { sendTelegramAlert } from '../adapters/telegramAdapter.js';

export interface WorkerSweepReport {
  timedOutOrders: number;
  expiringCashiersFlagged: number;
  ranAt: string;
}

export async function runPendingSweep(): Promise<WorkerSweepReport> {
  const now = Date.now();
  const timedOutIds: string[] = [];
  let expiringCashiersFlagged = 0;

  await db.update((store) => {
    // 1. Timeout expired pending orders
    for (const order of store.orders) {
      if (order.status === 'Pending' && new Date(order.expiresAt).getTime() < now) {
        order.status = 'Timeout';
        order.updatedAt = new Date(now).toISOString();
        timedOutIds.push(order.id);
        appendLog(
          store,
          order.userId,
          'warn',
          'worker',
          `Pending order ${order.orderId} expired after payment window and marked Timeout`,
          { orderId: order.orderId }
        );
      }
    }

    // 2. Flag expiring cashier sessions (< 48 hours remaining)
    for (const cashier of store.connectedCashiers) {
      if (!cashier.isActive) continue;
      const msLeft = new Date(cashier.sessionExpiresAt).getTime() - now;
      if (msLeft < 0 && cashier.status !== 'needs_reauth') {
        cashier.status = 'needs_reauth';
        expiringCashiersFlagged += 1;
        const user = store.users.find((u) => u.id === cashier.userId);
        if (user && cashier.telegramAlerts && user.notifications.expiryWarnings) {
          void sendTelegramAlert(store, user, `Cashier session EXPIRED: ${cashier.displayName}. Please re-verify OTP.`);
        }
      } else if (msLeft > 0 && msLeft < 48 * 3_600_000 && cashier.status === 'connected') {
        cashier.status = 'expiring_soon';
        expiringCashiersFlagged += 1;
      }
    }

    store.meta.lastWorkerRunAt = new Date(now).toISOString();
  });

  // 3. Fire timeout webhooks outside the store write lock
  if (timedOutIds.length > 0) {
    const store = db.read();
    for (const id of timedOutIds) {
      const order = store.orders.find((o) => o.id === id);
      if (order) {
        await dispatchOrderWebhooks(order, 'payment.timeout');
      }
    }
  }

  return {
    timedOutOrders: timedOutIds.length,
    expiringCashiersFlagged,
    ranAt: new Date(now).toISOString(),
  };
}
