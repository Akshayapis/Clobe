import crypto from 'node:crypto';
import type { RechargeOperator } from '../types.js';

export function executeLocalRecharge(operator: RechargeOperator, targetNumber: string, amount: number) {
  const prefix = operator.shortCode.replace(/[^A-Z]/g, '').slice(0, 4) || 'GRCH';
  const ref = `${prefix}${crypto.randomInt(10000000, 99999999)}`;
  const commission = Number(((amount * operator.commissionPct) / 100).toFixed(2));
  const netDebited = Number((amount - commission).toFixed(2));
  return {
    status: 'Success' as const,
    operatorRef: ref,
    commission,
    netDebited,
    message: `Recharge of ₹${amount.toFixed(2)} processed for ${targetNumber} via ${operator.name} (local adapter).`,
  };
}
