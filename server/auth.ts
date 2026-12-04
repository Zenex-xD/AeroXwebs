import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';

export interface VerifiedTelegramUser {
  id: string;
  firstName: string;
  lastName: string;
  displayName: string;
  username: string;
  photoUrl?: string;
}

export interface SessionPayload {
  telegramId: string;
  role: 'admin' | 'user';
  exp: number;
}

export interface AuthenticatedRequest extends Request {
  session?: SessionPayload;
}

// Ephemeral fallback signing key if SESSION_SECRET is not provided in env
const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString('hex');

function getSessionSecret(): string {
  return process.env.SESSION_SECRET?.trim() || EPHEMERAL_SESSION_SECRET;
}

export function getBotToken(): string {
  return (
    process.env.BOT_TOKEN?.trim() ||
    process.env.TELEGRAM_BOT_TOKEN?.trim() ||
    ''
  );
}

export function getAdminIds(): string[] {
  const raw =
    process.env.ADMIN_ID?.trim() ||
    process.env.TELEGRAM_ADMIN_CHAT_ID?.trim() ||
    '';

  return raw
    .split(',')
    .map((id) => id.trim())
    .filter((id) => /^\d{3,20}$/.test(id));
}

export function getPrimaryAdminId(): string {
  return getAdminIds()[0] || '';
}

export function isTelegramAdmin(telegramId: string): boolean {
  const admins = getAdminIds();
  return admins.includes(String(telegramId).trim());
}

export function getWebhookSecretToken(): string {
  const botToken = getBotToken();
  if (!botToken) return '';
  return crypto
    .createHmac('sha256', 'aerox-telegram-webhook-secret')
    .update(botToken)
    .digest('hex')
    .slice(0, 48);
}

/**
 * Verifies Telegram Mini App `initData` strictly according to Telegram WebApp specification:
 * https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
 */
export function verifyTelegramInitData(
  initData: string,
  botToken: string,
  maxAgeSeconds = 86_400
): VerifiedTelegramUser | null {
  if (!initData || !botToken) return null;

  let normalized = initData.trim();
  // If extracted directly from URL hash/query, decode once if needed
  if (!normalized.includes('=') && normalized.includes('%3D')) {
    try {
      normalized = decodeURIComponent(normalized);
    } catch {
      return null;
    }
  }

  const params = new URLSearchParams(normalized);
  const receivedHash = params.get('hash');
  if (!receivedHash || !/^[0-9a-f]{64}$/i.test(receivedHash)) {
    console.warn('[auth] Telegram initData missing valid hash parameter');
    return null;
  }

  const authDate = Number(params.get('auth_date') || 0);
  const nowSec = Math.floor(Date.now() / 1000);
  if (!Number.isFinite(authDate) || authDate <= 0 || nowSec - authDate > maxAgeSeconds) {
    console.warn('[auth] Telegram initData auth_date expired or invalid');
    return null;
  }

  const pairs: string[] = [];
  for (const [key, value] of params.entries()) {
    if (key === 'hash') continue;
    pairs.push(`${key}=${value}`);
  }
  pairs.sort();
  const dataCheckString = pairs.join('\n');

  const secretKey = crypto
    .createHmac('sha256', 'WebAppData')
    .update(botToken)
    .digest();

  const computedHash = crypto
    .createHmac('sha256', secretKey)
    .update(dataCheckString)
    .digest('hex');

  const receivedBuf = Buffer.from(receivedHash.toLowerCase(), 'hex');
  const computedBuf = Buffer.from(computedHash.toLowerCase(), 'hex');
  if (
    receivedBuf.length !== computedBuf.length ||
    !crypto.timingSafeEqual(receivedBuf, computedBuf)
  ) {
    console.warn('[auth] Telegram initData HMAC signature mismatch (verify BOT_TOKEN matches the bot opening this Mini App)');
    return null;
  }

  const userRaw = params.get('user');
  if (!userRaw) {
    console.warn('[auth] Telegram initData verified but missing user object');
    return null;
  }

  try {
    const parsed = JSON.parse(userRaw) as {
      id?: number | string;
      first_name?: string;
      last_name?: string;
      username?: string;
      photo_url?: string;
    };

    const idStr = parsed.id !== undefined ? String(parsed.id).trim() : '';
    if (!/^\d{3,20}$/.test(idStr)) return null;

    const firstName = (parsed.first_name || '').trim().slice(0, 64);
    const lastName = (parsed.last_name || '').trim().slice(0, 64);
    const displayName = [firstName, lastName].filter(Boolean).join(' ').trim() || `User ${idStr}`;
    const cleanUsername = parsed.username
      ? `@${parsed.username.replace(/^@+/, '').trim().slice(0, 48)}`
      : `@tg_${idStr}`;
    const photoUrl =
      typeof parsed.photo_url === 'string' &&
      /^https?:\/\//i.test(parsed.photo_url.trim())
        ? parsed.photo_url.trim().slice(0, 512)
        : undefined;

    return {
      id: idStr,
      firstName,
      lastName,
      displayName,
      username: cleanUsername,
      photoUrl,
    };
  } catch {
    return null;
  }
}

export function signSessionToken(
  telegramId: string,
  role: 'admin' | 'user',
  ttlSeconds = 60 * 60 * 12
): string {
  const payload: SessionPayload = {
    telegramId,
    role,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as Partial<SessionPayload>;
    if (
      typeof payload.telegramId !== 'string' ||
      (payload.role !== 'admin' && payload.role !== 'user') ||
      typeof payload.exp !== 'number'
    ) {
      return null;
    }
    if (payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload as SessionPayload;
  } catch {
    return null;
  }
}

function extractBearerToken(req: Request): string {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return '';
  return header.slice(7).trim();
}

export function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const token = extractBearerToken(req);
  const session = verifySessionToken(token);
  if (!session) {
    res.status(401).json({ ok: false, error: 'Authentication required.' });
    return;
  }
  req.session = session;
  next();
}

export function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const token = extractBearerToken(req);
  const session = verifySessionToken(token);
  if (!session) {
    res.status(401).json({ ok: false, error: 'Authentication required.' });
    return;
  }
  if (session.role !== 'admin') {
    res.status(403).json({ ok: false, error: 'Admin privileges required.' });
    return;
  }
  req.session = session;
  next();
}
