import { config } from '../config.js';
import type { AppDatabase, User } from '../types.js';
import { appendLog } from './upiAdapter.js';

export async function sendTelegramAlert(
  db: AppDatabase,
  user: User,
  text: string,
  meta: Record<string, unknown> = {}
): Promise<{ delivered: boolean; mode: 'live' | 'local' }> {
  const token = user.notifications.telegramBotToken || config.telegramBotToken;
  const chatId = user.notifications.telegramChatId;

  if (!user.notifications.telegramEnabled) {
    return { delivered: false, mode: 'local' };
  }

  if (token && chatId && config.adapterMode === 'live') {
    try {
      const resp = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML' }),
        signal: AbortSignal.timeout(5000),
      });
      if (resp.ok) {
        appendLog(db, user.id, 'success', 'api', `Telegram alert delivered to ${chatId}`, meta);
        return { delivered: true, mode: 'live' };
      }
    } catch (err) {
      appendLog(db, user.id, 'warn', 'api', `Telegram live send failed; recorded locally (${String(err)})`, meta);
    }
  }

  appendLog(db, user.id, 'info', 'api', `[Local Telegram Adapter] ${text}`, {
    chatId: chatId || 'unconfigured',
    adapter: 'local',
    ...meta,
  });
  return { delivered: true, mode: 'local' };
}
