/**
 * Standalone GuruPay Gateway Background Worker
 * Run via: npm run worker
 * Sweeps expired pending orders, updates expiring cashier sessions, and dispatches timeout webhooks.
 */
import { config } from '../apps/api/src/config.js';
import { db } from '../apps/api/src/storage/jsonStore.js';
import { runPendingSweep } from '../apps/api/src/services/workerService.js';

async function main() {
  await db.init();
  console.log(`[worker] GuruPay pending watcher started (interval=${config.workerIntervalMs}ms, store=${db.location})`);

  const runOnce = async () => {
    const report = await runPendingSweep();
    if (report.timedOutOrders > 0 || report.expiringCashiersFlagged > 0) {
      console.log(`[worker] ${report.ranAt} timedOut=${report.timedOutOrders} expiring=${report.expiringCashiersFlagged}`);
    }
  };

  await runOnce();
  setInterval(() => {
    void runOnce().catch((err) => console.error('[worker] sweep error:', err));
  }, Math.max(5000, config.workerIntervalMs));
}

void main();
