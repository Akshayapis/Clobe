import crypto from 'node:crypto';

export function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { hash: derived, salt: actualSalt };
}

export function verifyPassword(password: string, expectedHash: string, salt: string): boolean {
  const actual = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function generateId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

export function generateToken(bytes = 24): string {
  return crypto.randomBytes(bytes).toString('base64url');
}

export function generateApiKey(sandbox = false): string {
  const prefix = sandbox ? 'gurutest_' : 'gurukey_';
  return prefix + crypto.randomBytes(18).toString('hex');
}

export function generateWebhookSecret(): string {
  return 'whsec_' + crypto.randomBytes(18).toString('hex');
}

export function signWebhookPayload(rawBody: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
}

export function generateUtr(): string {
  const ts = Date.now().toString().slice(-6);
  const rand = crypto.randomInt(100000, 999999).toString();
  return `${ts}${rand}`;
}

export function generateOtp(): string {
  return crypto.randomInt(100000, 999999).toString();
}

export function maskSecret(value: string, visibleEnd = 4): string {
  if (!value) return '';
  if (value.length <= visibleEnd + 4) return '•'.repeat(value.length);
  return `${value.slice(0, Math.min(8, value.length - visibleEnd))}${'•'.repeat(Math.max(6, value.length - visibleEnd - 8))}${value.slice(-visibleEnd)}`;
}

export function maskMobile(mobile: string): string {
  const digits = mobile.replace(/\D/g, '');
  if (digits.length < 4) return '****';
  return `${digits.slice(0, 2)}••••${digits.slice(-2)}`;
}
