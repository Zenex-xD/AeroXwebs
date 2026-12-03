import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PLAN_CATALOG: Record<string, { duration: string; price: string }> = {
  '7d': { duration: '7 Days', price: '₹149' },
  '15d': { duration: '15 Days', price: '₹249' },
  '30d': { duration: '30 Days', price: '₹399' },
};

// Lightweight per-IP rate limit (max 6 requests per minute)
const requestBuckets = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const windowMs = 60_000;
  const maxRequests = 6;
  const bucket = requestBuckets.get(ip);

  if (!bucket || now > bucket.resetAt) {
    requestBuckets.set(ip, { count: 1, resetAt: now + windowMs });
    return false;
  }

  if (bucket.count >= maxRequests) {
    return true;
  }

  bucket.count += 1;
  return false;
}

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\r\n]+/g, ' ').trim().slice(0, maxLen);
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '16kb' }));

  app.post('/api/subscription-request', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({
        ok: false,
        error: 'Too many requests. Please wait a minute before trying again.',
      });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const planId = typeof body?.planId === 'string' ? body.planId : '';
    const plan = PLAN_CATALOG[planId];

    if (!plan) {
      res.status(400).json({ ok: false, error: 'Invalid subscription plan.' });
      return;
    }

    const displayName = sanitizeText(body?.displayName, 64) || 'Unknown User';
    const username = sanitizeText(body?.username, 64) || 'N/A';
    const rawTelegramId = sanitizeText(body?.telegramId, 32);
    const telegramId = /^\d{3,20}$/.test(rawTelegramId) ? rawTelegramId : 'N/A';

    const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
    const adminChatId = process.env.TELEGRAM_ADMIN_CHAT_ID?.trim();

    if (!botToken || !adminChatId) {
      res.status(503).json({
        ok: false,
        configured: false,
        error:
          'Telegram bot is not configured yet. Add TELEGRAM_BOT_TOKEN and TELEGRAM_ADMIN_CHAT_ID in Settings -> Secrets.',
      });
      return;
    }

    const messageText = [
      'AeroX Webs — New Subscription Request',
      '',
      `Plan: ${plan.duration} (${plan.price})`,
      `Name: ${displayName}`,
      `Username: ${username}`,
      `Telegram ID: ${telegramId}`,
    ].join('\n');

    try {
      const telegramResponse = await fetch(
        `https://api.telegram.org/bot${encodeURIComponent(botToken)}/sendMessage`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: adminChatId,
            text: messageText,
          }),
        }
      );

      if (!telegramResponse.ok) {
        res.status(502).json({
          ok: false,
          error:
            'Telegram rejected the message. Verify your bot token, admin chat ID, and make sure you have pressed /start on the bot.',
        });
        return;
      }

      res.json({
        ok: true,
        plan: plan.duration,
        price: plan.price,
      });
    } catch {
      res.status(502).json({
        ok: false,
        error: 'Could not reach Telegram API. Please try again.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AeroX Webs server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
