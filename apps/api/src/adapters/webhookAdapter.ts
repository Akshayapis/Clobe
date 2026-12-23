import { config } from '../config.js';
import { db } from '../storage/jsonStore.js';
import type { OrderRecord, WebhookDelivery } from '../types.js';
import { generateId, signWebhookPayload } from '../utils/crypto.js';
import { appendLog } from './upiAdapter.js';

export function buildOrderWebhookPayload(order: OrderRecord): Record<string, unknown> {
  return {
    order_id: order.orderId,
    status: order.status,
    amount: order.amount.toFixed(2),
    routed_amount: order.routedAmount.toFixed(2),
    utr: order.utr || '',
    customer_mobile: order.customerMobile || '',
    remark: order.remark || '',
    cashier: order.cashierName || '',
    created_at: order.createdAt,
  };
}

export async function dispatchWebhook(params: {
  userId: string;
  event: string;
  orderId: string;
  payload: Record<string, unknown>;
  url: string;
  endpointId?: string | null;
  signingEnabled?: boolean;
  secret?: string;
  attempt?: number;
}): Promise<WebhookDelivery> {
  const rawBody = JSON.stringify(params.payload);
  const signature =
    params.signingEnabled && params.secret ? signWebhookPayload(rawBody, params.secret) : '';

  const start = Date.now();
  let statusCode = 0;
  let responseBody = '';
  let success = false;

  try {
    // Allow internal loopback sink even in offline sandboxes
    const isInternalSink = params.url.includes('/api/internal/webhook-sink');
    if (isInternalSink || config.adapterMode === 'live' || params.url.startsWith('http://127.0.0.1') || params.url.startsWith('http://localhost')) {
      const targetUrl = isInternalSink
        ? `http://127.0.0.1:${config.port}/api/internal/webhook-sink`
        : params.url;
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-GuruPay-Event': params.event,
      };
      if (signature) headers['X-GuruPay-Signature'] = signature;

      const resp = await fetch(targetUrl, {
        method: 'POST',
        headers,
        body: rawBody,
        signal: AbortSignal.timeout(config.webhookTimeoutMs),
      });
      statusCode = resp.status;
      responseBody = (await resp.text()).slice(0, 500);
      success = resp.ok;
    } else {
      // Deterministic local adapter simulation for unreachable external demo URLs
      statusCode = 200;
      responseBody = JSON.stringify({
        status: 'acknowledged',
        adapter: 'local_mock_webhook',
        note: 'External HTTP disabled in ADAPTER_MODE=local. Set ADAPTER_MODE=live to POST externally.',
      });
      success = true;
    }
  } catch (err) {
    statusCode = 0;
    responseBody = err instanceof Error ? err.message : String(err);
    success = false;
  }

  const latencyMs = Math.max(1, Date.now() - start);
  const delivery: WebhookDelivery = {
    id: generateId('whd'),
    userId: params.userId,
    endpointId: params.endpointId || null,
    url: params.url,
    event: params.event,
    orderId: params.orderId,
    requestBody: params.payload,
    signature,
    statusCode,
    responseBody,
    latencyMs,
    success,
    attempt: params.attempt || 1,
    createdAt: new Date().toISOString(),
  };

  await db.update((data) => {
    data.webhookDeliveries.unshift(delivery);
    appendLog(
      data,
      params.userId,
      success ? 'success' : 'error',
      'webhook',
      `Webhook ${params.event} for ${params.orderId} -> HTTP ${statusCode || 'ERR'} (${latencyMs}ms)`,
      { url: params.url, statusCode, latencyMs }
    );
  });

  return delivery;
}

export async function dispatchOrderWebhooks(order: OrderRecord, event: string): Promise<void> {
  const snapshot = db.read();
  const user = snapshot.users.find((u) => u.id === order.userId);
  if (!user) return;

  const payload = buildOrderWebhookPayload(order);
  const endpoints = snapshot.webhookEndpoints.filter(
    (ep) =>
      ep.userId === user.id &&
      ep.active &&
      ep.events.includes(event as 'payment.success' | 'payment.failed' | 'payment.timeout' | 'refund.processed')
  );

  // Per docs: primary webhook URL sends on payment.success when no duplicate endpoint matches
  const targets = [...endpoints];
  if (
    event === 'payment.success' &&
    user.primaryWebhookUrl &&
    !endpoints.some((ep) => ep.url === user.primaryWebhookUrl)
  ) {
    targets.push({
      id: 'primary',
      userId: user.id,
      label: 'Primary Webhook',
      url: user.primaryWebhookUrl,
      events: ['payment.success'],
      signingEnabled: user.webhookSigningEnabled,
      secret: user.webhookSecret,
      active: true,
      createdAt: user.createdAt,
    });
  }

  for (const target of targets) {
    await dispatchWebhook({
      userId: user.id,
      endpointId: target.id === 'primary' ? null : target.id,
      url: target.url,
      event,
      orderId: order.orderId,
      payload,
      signingEnabled: target.signingEnabled,
      secret: target.secret,
    });
  }
}
