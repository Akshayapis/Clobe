import { config } from '../config.js';
import type { AppDatabase } from '../types.js';
import { appendLog } from './upiAdapter.js';

export function sendEmailNotification(
  db: AppDatabase,
  userId: string,
  to: string,
  subject: string,
  body: string
): { delivered: boolean; mode: 'local' | 'smtp_configured' } {
  const mode = config.smtpHost ? 'smtp_configured' : 'local';
  appendLog(db, userId, 'info', 'api', `[Email Adapter:${mode}] To=${to} | ${subject}`, {
    preview: body.slice(0, 140),
  });
  return { delivered: true, mode };
}
