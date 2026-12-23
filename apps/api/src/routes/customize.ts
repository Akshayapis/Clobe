import { Router } from 'express';
import { z } from 'zod';
import { db } from '../storage/jsonStore.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { appendLog } from '../adapters/upiAdapter.js';

export const customizeRouter = Router();
customizeRouter.use(requireAuth);

customizeRouter.get('/', (req: AuthedRequest, res) => {
  const store = db.read();
  const plan = store.plans.find((p) => p.id === req.user!.planId) || store.plans[0];
  res.json({
    status: 'success',
    branding: req.user!.branding,
    canHideGuruPayBranding: plan.hideBranding,
    planName: plan.name,
  });
});

const brandingSchema = z.object({
  companyName: z.string().trim().min(2).max(80),
  logoUrl: z.string().max(400_000),
  logoSize: z.enum(['small', 'medium', 'large']),
  themeColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a valid 6-digit hex color'),
  themePreset: z.enum(['cyan', 'blue', 'purple', 'green', 'dark', 'custom']),
  supportNumber: z.string().trim().max(24),
  footerNote: z.string().trim().max(120),
  showUpiApps: z.boolean(),
  showQrCode: z.boolean(),
  hideGuruPayBranding: z.boolean(),
  enabledIntentApps: z.array(z.string()).max(10),
});

customizeRouter.put(
  '/',
  asyncHandler(async (req: AuthedRequest, res) => {
    const body = brandingSchema.parse(req.body);
    let saved: unknown;
    await db.update((store) => {
      const liveUser = store.users.find((u) => u.id === req.user!.id)!;
      const plan = store.plans.find((p) => p.id === liveUser.planId) || store.plans[0];
      liveUser.branding = {
        ...body,
        hideGuruPayBranding: plan.hideBranding ? body.hideGuruPayBranding : false,
      };
      liveUser.updatedAt = new Date().toISOString();
      appendLog(store, liveUser.id, 'info', 'api', `Checkout branding updated (theme ${body.themeColor})`);
      saved = liveUser.branding;
    });
    res.json({ status: 'success', branding: saved });
  })
);
