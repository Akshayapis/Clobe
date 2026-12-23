import { Router } from 'express';
import { z } from 'zod';
import { db } from '../storage/jsonStore.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { dispatchWebhook } from '../adapters/webhookAdapter.js';
import { generateId, generateWebhookSecret } from '../utils/crypto.js';

export const webhooksRouter = Router();

// Public internal loopback sink so "Send Test Webhook" completes a real HTTP round-trip locally
export const internalWebhookSinkRouter = Router();
internalWebhookSinkRouter.post('/webhook-sink', (req, res) => {
  res.status(200).json({
    status: 'acknowledged',
    receivedEvent: req.headers['x-gurupay-event'] || 'unknown',
    orderId: req.body?.order_id || null,
    signed: Boolean(req.headers['x-gurupay-signature']),
    timestamp: new Date().toISOString(),
  });
});

webhooksRouter.use(requireAuth);

webhooksRouter.get('/', (req: AuthedRequest, res) => {
  const store = db.read();
  const user = req.user!;
  res.json({
    status: 'success',
    primaryWebhookUrl: user.primaryWebhookUrl,
    webhookSecret: user.webhookSecret,
    webhookSigningEnabled: user.webhookSigningEnabled,
    endpoints: store.webhookEndpoints.filter((e) => e.userId === user.id),
    deliveries: store.webhookDeliveries.filter((d) => d.userId === user.id).slice(0, 50),
  });
});

const createEndpointSchema = z.object({
  label: z.string().trim().min(2).max(60),
  url: z.string().trim().url('Enter a valid http/https webhook URL'),
  events: z
    .array(z.enum(['payment.success', 'payment.failed', 'payment.timeout', 'refund.processed']))
    .min(1),
  signingEnabled: z.boolean().optional().default(true),
});

webhooksRouter.post(
  '/endpoints',
  asyncHandler(async (req: AuthedRequest, res) => {
    const body = createEndpointSchema.parse(req.body);
    let endpoint: unknown;
    await db.update((store) => {
      const record = {
        id: generateId('wh'),
        userId: req.user!.id,
        label: body.label,
        url: body.url,
        events: body.events,
        signingEnabled: body.signingEnabled,
        secret: generateWebhookSecret(),
        active: true,
        createdAt: new Date().toISOString(),
      };
      store.webhookEndpoints.unshift(record);
      endpoint = record;
    });
    res.status(201).json({ status: 'success', endpoint });
  })
);

webhooksRouter.patch(
  '/endpoints/:id',
  asyncHandler(async (req: AuthedRequest, res) => {
    await db.update((store) => {
      const ep = store.webhookEndpoints.find((e) => e.id === req.params.id && e.userId === req.user!.id);
      if (!ep) return;
      if (typeof req.body?.active === 'boolean') ep.active = req.body.active;
      if (typeof req.body?.signingEnabled === 'boolean') ep.signingEnabled = req.body.signingEnabled;
    });
    res.json({ status: 'success' });
  })
);

webhooksRouter.delete(
  '/endpoints/:id',
  asyncHandler(async (req: AuthedRequest, res) => {
    await db.update((store) => {
      store.webhookEndpoints = store.webhookEndpoints.filter((e) => !(e.id === req.params.id && e.userId === req.user!.id));
    });
    res.json({ status: 'success' });
  })
);

webhooksRouter.put(
  '/primary',
  asyncHandler(async (req: AuthedRequest, res) => {
    const url = String(req.body?.url || '').trim();
    const signingEnabled = Boolean(req.body?.signingEnabled);
    if (url && !/^https?:\/\//.test(url)) {
      res.status(400).json({ status: 'error', message: 'Webhook URL must start with http:// or https://' });
      return;
    }
    await db.update((store) => {
      const user = store.users.find((u) => u.id === req.user!.id)!;
      user.primaryWebhookUrl = url;
      user.webhookSigningEnabled = signingEnabled;
      user.updatedAt = new Date().toISOString();
    });
    res.json({ status: 'success', message: 'Primary webhook configuration saved.' });
  })
);

webhooksRouter.post(
  '/test',
  asyncHandler(async (req: AuthedRequest, res) => {
    const store = db.read();
    const user = req.user!;
    const endpointId = req.body?.endpointId as string | undefined;
    const ep = endpointId
      ? store.webhookEndpoints.find((e) => e.id === endpointId && e.userId === user.id)
      : undefined;

    const url = ep?.url || user.primaryWebhookUrl || `http://127.0.0.1:${process.env.API_PORT || 4000}/api/internal/webhook-sink`;
    const delivery = await dispatchWebhook({
      userId: user.id,
      endpointId: ep?.id || null,
      url,
      event: 'payment.success',
      orderId: `TEST_${Date.now().toString().slice(-6)}`,
      signingEnabled: ep ? ep.signingEnabled : user.webhookSigningEnabled,
      secret: ep ? ep.secret : user.webhookSecret,
      payload: {
        order_id: `TEST_${Date.now().toString().slice(-6)}`,
        status: 'Success',
        amount: '100.00',
        utr: '635700112233',
        customer_mobile: user.mobile,
        remark: 'Webhook Test Delivery',
        created_at: new Date().toISOString(),
      },
    });
    res.json({ status: 'success', delivery });
  })
);

webhooksRouter.post(
  '/deliveries/:id/retry',
  asyncHandler(async (req: AuthedRequest, res) => {
    const store = db.read();
    const existing = store.webhookDeliveries.find((d) => d.id === req.params.id && d.userId === req.user!.id);
    if (!existing) {
      res.status(404).json({ status: 'error', message: 'Delivery not found' });
      return;
    }
    const delivery = await dispatchWebhook({
      userId: req.user!.id,
      endpointId: existing.endpointId,
      url: existing.url,
      event: existing.event,
      orderId: existing.orderId,
      payload: existing.requestBody,
      signingEnabled: Boolean(existing.signature),
      secret: req.user!.webhookSecret,
      attempt: existing.attempt + 1,
    });
    res.json({ status: 'success', delivery });
  })
);
