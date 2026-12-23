import { Router } from 'express';
import { z } from 'zod';
import { db } from '../storage/jsonStore.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { appendLog } from '../adapters/upiAdapter.js';
import { sendTelegramAlert } from '../adapters/telegramAdapter.js';
import { eventBus } from '../utils/events.js';
import { generateApiKey, generateWebhookSecret } from '../utils/crypto.js';

export const apiKeysRouter = Router();
apiKeysRouter.use(requireAuth);

apiKeysRouter.get('/', (req: AuthedRequest, res) => {
  const store = db.read();
  const user = req.user!;
  const plan = store.plans.find((p) => p.id === user.planId) || store.plans[0];
  res.json({
    status: 'success',
    apiKey: user.apiKey,
    sandboxApiKey: user.sandboxApiKey,
    apiMode: user.apiMode,
    apiRequestsUsed: user.apiRequestsUsed,
    apiRequestsFree: plan.apiRequestsFree,
    apiAddonCredits: user.apiAddonCredits,
    addonCreditCost: plan.addonCreditCost,
    primaryWebhookUrl: user.primaryWebhookUrl,
    webhookSecret: user.webhookSecret,
    webhookSigningEnabled: user.webhookSigningEnabled,
    telegram: {
      enabled: user.notifications.telegramEnabled,
      chatId: user.notifications.telegramChatId,
      hasToken: Boolean(user.notifications.telegramBotToken),
    },
    lastDeliveries: store.webhookDeliveries.filter((d) => d.userId === user.id).slice(0, 10),
  });
});

apiKeysRouter.post(
  '/rotate',
  asyncHandler(async (req: AuthedRequest, res) => {
    const type = req.body?.type === 'sandbox' ? 'sandbox' : req.body?.type === 'webhook_secret' ? 'webhook_secret' : 'live';
    let value = '';
    await db.update((store) => {
      const user = store.users.find((u) => u.id === req.user!.id)!;
      if (type === 'sandbox') {
        user.sandboxApiKey = generateApiKey(true);
        value = user.sandboxApiKey;
      } else if (type === 'webhook_secret') {
        user.webhookSecret = generateWebhookSecret();
        value = user.webhookSecret;
      } else {
        user.apiKey = generateApiKey(false);
        value = user.apiKey;
      }
      user.updatedAt = new Date().toISOString();
      appendLog(store, user.id, 'warn', 'auth', `Rotated ${type} credential`);
    });
    res.json({ status: 'success', type, value });
  })
);

apiKeysRouter.put(
  '/mode',
  asyncHandler(async (req: AuthedRequest, res) => {
    const mode = req.body?.mode === 'sandbox' ? 'sandbox' : 'live';
    await db.update((store) => {
      const user = store.users.find((u) => u.id === req.user!.id)!;
      user.apiMode = mode;
      user.updatedAt = new Date().toISOString();
      appendLog(store, user.id, 'info', 'api', `API environment switched to ${mode.toUpperCase()}`);
    });
    res.json({ status: 'success', apiMode: mode });
  })
);

const telegramSchema = z.object({
  enabled: z.boolean(),
  botToken: z.string().trim().max(160).optional(),
  chatId: z.string().trim().max(64).optional(),
});

apiKeysRouter.put(
  '/telegram',
  asyncHandler(async (req: AuthedRequest, res) => {
    const body = telegramSchema.parse(req.body);
    await db.update((store) => {
      const user = store.users.find((u) => u.id === req.user!.id)!;
      user.notifications.telegramEnabled = body.enabled;
      if (body.botToken !== undefined) user.notifications.telegramBotToken = body.botToken;
      if (body.chatId !== undefined) user.notifications.telegramChatId = body.chatId;
      user.updatedAt = new Date().toISOString();
    });
    res.json({ status: 'success', message: 'Telegram alert settings updated.' });
  })
);

apiKeysRouter.post(
  '/telegram/test',
  asyncHandler(async (req: AuthedRequest, res) => {
    const store = db.read();
    const user = store.users.find((u) => u.id === req.user!.id)!;
    let result!: { delivered: boolean; mode: 'live' | 'local' };
    await db.update((data) => {
      const liveUser = data.users.find((u) => u.id === user.id)!;
      void liveUser;
    });
    result = await sendTelegramAlert(
      db.read(),
      user,
      'Test Alert from GuruPay Gateway — Smart Route & Expiry alerts are online!'
    );
    await db.flush();
    res.json({ status: 'success', ...result });
  })
);

apiKeysRouter.get('/logs', (req: AuthedRequest, res) => {
  const store = db.read();
  const level = String(req.query.level || 'all').toLowerCase();
  const category = String(req.query.category || 'all').toLowerCase();
  const search = String(req.query.search || '').trim().toLowerCase();

  let list = store.logs.filter((l) => l.userId === req.user!.id);
  if (level !== 'all') list = list.filter((l) => l.level === level);
  if (category !== 'all') list = list.filter((l) => l.category === category);
  if (search) {
    list = list.filter(
      (l) => l.message.toLowerCase().includes(search) || JSON.stringify(l.meta).toLowerCase().includes(search)
    );
  }
  res.json({ status: 'success', logs: list.slice(0, 200) });
});

// Server-Sent Events stream for real-time Live Logs
apiKeysRouter.get('/logs/stream', (req: AuthedRequest, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const userId = req.user!.id;
  const onLog = (log: unknown) => {
    res.write(`data: ${JSON.stringify(log)}\n\n`);
  };
  eventBus.on(`log:${userId}`, onLog);

  const heartbeat = setInterval(() => {
    res.write(': ping\n\n');
  }, 20_000);

  req.on('close', () => {
    clearInterval(heartbeat);
    eventBus.off(`log:${userId}`, onLog);
  });
});
