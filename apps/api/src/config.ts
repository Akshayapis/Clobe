import path from 'node:path';
import fs from 'node:fs';
import dotenv from 'dotenv';

// Load root .env if present (without failing when missing)
const rootCandidates = [
  path.resolve(process.cwd(), '.env'),
  path.resolve(process.cwd(), '../../.env'),
];
for (const envPath of rootCandidates) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
    break;
  }
}

const repoRoot = fs.existsSync(path.resolve(process.cwd(), 'apps/api'))
  ? process.cwd()
  : path.resolve(process.cwd(), '../..');

export const config = {
  repoRoot,
  nodeEnv: process.env.NODE_ENV || 'development',
  host: process.env.HOST || '0.0.0.0',
  port: Number(process.env.API_PORT || process.env.PORT || 4000),
  publicBaseUrl: process.env.PUBLIC_BASE_URL || 'http://localhost:5173',
  storageDriver: (process.env.STORAGE_DRIVER || 'json').toLowerCase(),
  dataFilePath: process.env.DATA_FILE_PATH
    ? path.resolve(repoRoot, process.env.DATA_FILE_PATH)
    : path.resolve(repoRoot, 'storage/data/app_data.json'),
  sessionTtlHours: Number(process.env.SESSION_TTL_HOURS || 168),
  rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 60_000),
  rateLimitMaxRequests: Number(process.env.RATE_LIMIT_MAX_REQUESTS || 240),
  apiRateLimitMaxRequests: Number(process.env.API_RATE_LIMIT_MAX_REQUESTS || 150),
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  seedMerchant: {
    name: process.env.SEED_MERCHANT_NAME || 'Akshay',
    company: process.env.SEED_MERCHANT_COMPANY || 'Akshay Digital Mart',
    mobile: process.env.SEED_MERCHANT_MOBILE || '9876543210',
    email: process.env.SEED_MERCHANT_EMAIL || 'akshay@gurupay.local',
    password: process.env.SEED_MERCHANT_PASSWORD || 'DemoPass@2026',
  },
  seedFreeMerchant: {
    name: process.env.SEED_FREE_NAME || 'Demo Free User',
    company: process.env.SEED_FREE_COMPANY || 'Starter Store',
    mobile: process.env.SEED_FREE_MOBILE || '9123456789',
    email: process.env.SEED_FREE_EMAIL || 'free@gurupay.local',
    password: process.env.SEED_FREE_PASSWORD || 'FreePass@2026',
  },
  enableEmbeddedWorker: process.env.ENABLE_EMBEDDED_WORKER !== 'false',
  workerIntervalMs: Number(process.env.WORKER_INTERVAL_MS || 15_000),
  adapterMode: (process.env.ADAPTER_MODE || 'local').toLowerCase(),
  telegramBotToken: process.env.TELEGRAM_BOT_TOKEN || '',
  smtpHost: process.env.SMTP_HOST || '',
  smtpPort: Number(process.env.SMTP_PORT || 587),
  smtpUser: process.env.SMTP_USER || '',
  smtpPass: process.env.SMTP_PASS || '',
  smtpFrom: process.env.SMTP_FROM || 'no-reply@gurupay.local',
  webhookTimeoutMs: Number(process.env.WEBHOOK_TIMEOUT_MS || 8000),
  webDistPath: path.resolve(repoRoot, 'apps/web/dist'),
};
