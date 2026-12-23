import type {
  AppDatabase,
  CashierProviderId,
  ConnectedCashier,
  OrderRecord,
  SystemLog,
  User,
} from '../types.js';
import { generateId } from '../utils/crypto.js';
import { eventBus } from '../utils/events.js';

export function appendLog(
  db: AppDatabase,
  userId: string,
  level: SystemLog['level'],
  category: SystemLog['category'],
  message: string,
  meta: Record<string, unknown> = {}
): SystemLog {
  const entry: SystemLog = {
    id: generateId('log'),
    userId,
    level,
    category,
    message,
    meta,
    createdAt: new Date().toISOString(),
  };
  db.logs.unshift(entry);
  eventBus.emitLog(entry);
  return entry;
}

export function buildUpiUri(params: {
  vpa: string;
  payeeName: string;
  amount: number;
  orderId: string;
  note?: string;
}): string {
  const query = new URLSearchParams({
    pa: params.vpa,
    pn: params.payeeName.slice(0, 48),
    am: params.amount.toFixed(2),
    cu: 'INR',
    tn: (params.note || params.orderId).slice(0, 50),
    tr: params.orderId,
  });
  return `upi://pay?${query.toString()}`;
}

export function selectSmartRouteCashier(
  db: AppDatabase,
  user: User,
  amount: number,
  preferredCashierId?: string | null
): { cashier: ConnectedCashier | null; routedAmount: number; reason: string } {
  const eligible = db.connectedCashiers.filter(
    (c) =>
      c.userId === user.id &&
      c.isActive &&
      c.status !== 'paused' &&
      c.todayCollected + amount <= c.dailyLimit
  );

  if (preferredCashierId) {
    const chosen = eligible.find((c) => c.id === preferredCashierId);
    if (chosen) {
      const routedAmount = computeClashSafeAmount(db, user, chosen, amount);
      return {
        cashier: chosen,
        routedAmount,
        reason: `Explicitly assigned to ${chosen.displayName}`,
      };
    }
  }

  if (eligible.length === 0) {
    return {
      cashier: null,
      routedAmount: Number(amount.toFixed(2)),
      reason: 'No active cashier available within daily cap; fallback sandbox VPA used',
    };
  }

  let selected: ConnectedCashier;
  let reason = '';

  const pendingSameAmount = new Set(
    db.orders
      .filter(
        (o) =>
          o.userId === user.id &&
          o.status === 'Pending' &&
          Math.abs(o.amount - amount) < 0.001 &&
          o.cashierId
      )
      .map((o) => o.cashierId as string)
  );

  // Avoid cashiers that already hold a pending identical amount when possible
  const nonClashing = eligible.filter((c) => !pendingSameAmount.has(c.id));
  const pool = user.clashAvoidanceEnabled && nonClashing.length > 0 ? nonClashing : eligible;

  switch (user.routingMode) {
    case 'least_load':
      selected = [...pool].sort(
        (a, b) => a.todayCollected / Math.max(1, a.dailyLimit) - b.todayCollected / Math.max(1, b.dailyLimit)
      )[0];
      reason = `Least load ratio (${Math.round((selected.todayCollected / Math.max(1, selected.dailyLimit)) * 100)}%)`;
      break;
    case 'priority':
    case 'failover':
      selected = [...pool].sort((a, b) => {
        if (a.isPrimary !== b.isPrimary) return a.isPrimary ? -1 : 1;
        return a.priority - b.priority;
      })[0];
      reason = selected.isPrimary
        ? `Primary failover route (priority #${selected.priority})`
        : `Failover priority #${selected.priority}`;
      break;
    case 'round_robin':
    default: {
      const sorted = [...pool].sort((a, b) => a.priority - b.priority);
      const cursor = db.meta.roundRobinCursor[user.id] || 0;
      selected = sorted[cursor % sorted.length];
      db.meta.roundRobinCursor[user.id] = (cursor + 1) % 1_000_000;
      reason =
        nonClashing.length > 0 && nonClashing.length < eligible.length
          ? `Round-robin (skipped clashing cashier for ₹${amount.toFixed(2)})`
          : `Round-robin rotation (slot ${(cursor % sorted.length) + 1}/${sorted.length})`;
      break;
    }
  }

  const routedAmount = computeClashSafeAmount(db, user, selected, amount);
  return { cashier: selected, routedAmount, reason };
}

function computeClashSafeAmount(
  db: AppDatabase,
  user: User,
  cashier: ConnectedCashier,
  baseAmount: number
): number {
  if (!user.clashAvoidanceEnabled) return Number(baseAmount.toFixed(2));
  const used = new Set(
    db.orders
      .filter((o) => o.userId === user.id && o.status === 'Pending' && o.cashierId === cashier.id)
      .map((o) => o.routedAmount.toFixed(2))
  );
  let candidate = Number(baseAmount.toFixed(2));
  let offset = 0;
  while (used.has(candidate.toFixed(2)) && offset < 25) {
    offset += 1;
    candidate = Number((baseAmount + offset * 0.01).toFixed(2));
  }
  return candidate;
}

export function getProviderDefaultVpa(providerId: CashierProviderId, mobile: string, db: AppDatabase): string {
  const cat = db.cashierCatalog.find((c) => c.id === providerId);
  const cleanDigits = mobile.replace(/\D/g, '') || 'merchant';
  return `${cleanDigits}${cat?.defaultVpaSuffix || '@upi'}`;
}

export function triggerSoundBoxEvent(db: AppDatabase, order: OrderRecord): void {
  const user = db.users.find((u) => u.id === order.userId);
  if (!user || !user.notifications.soundboxAutoAnnounce) return;
  const device = db.soundboxDevices.find((d) => d.userId === user.id && d.online) || null;
  const template =
    device?.template || 'Received rupees {amount} on {cashier} via GuruPay Gateway.';
  const spokenText = template
    .replaceAll('{amount}', order.amount.toFixed(order.amount % 1 === 0 ? 0 : 2))
    .replaceAll('{cashier}', order.cashierName || 'GuruPay UPI')
    .replaceAll('{order_id}', order.orderId);

  const now = new Date().toISOString();
  db.soundboxEvents.unshift({
    id: generateId('sbe'),
    userId: user.id,
    deviceId: device?.id || null,
    orderId: order.orderId,
    amount: order.amount,
    cashierName: order.cashierName,
    spokenText,
    language: device?.language || 'hinglish',
    createdAt: now,
  });
  if (db.soundboxEvents.length > 100) db.soundboxEvents = db.soundboxEvents.slice(0, 100);
  if (device) device.lastSpokeAt = now;

  appendLog(db, user.id, 'info', 'soundbox', `SoundBox queued: "${spokenText}"`, {
    orderId: order.orderId,
  });
}
