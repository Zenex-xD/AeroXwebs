import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import express from 'express';
import path from 'node:path';
import {
  getAdminIds,
  getBotToken,
  getPrimaryAdminId,
  getWebhookSecretToken,
  isTelegramAdmin,
  requireAdmin,
  requireAuth,
  signSessionToken,
  verifyTelegramInitData,
  type AuthenticatedRequest,
} from './server/auth.ts';
import {
  checkDatabaseHealth,
  computeExtendedExpiry,
  createWebsite,
  extendUserSubscription,
  getCategoryPricing,
  getNotifiedCategoryIds,
  getUserById,
  getUserByTelegramId,
  getUserStats,
  getWebsiteById,
  getWebsiteBySlug,
  listAllUsers,
  listAllWebsites,
  listBroadcasts,
  listWebsitesForTelegramId,
  recordWebsiteVisit,
  saveBroadcast,
  toggleBlockUser,
  toggleCategoryNotification,
  updateCategoryPricing,
  updateWebsiteTheme,
  upsertTelegramUser,
} from './server/db.ts';
import {
  renderPublicWebsiteHtml,
  renderUnavailablePage,
} from './server/publicSite.ts';
import {
  handleTelegramUpdate,
  initTelegramBotIntegration,
  resolvePublicAppUrl,
  sendTelegramMessage,
  type TelegramUpdate,
} from './server/telegramBot.ts';

const PLAN_CATALOG: Record<string, { duration: string; price: string }> = {
  '7d': { duration: '7 Days', price: '₹149' },
  '15d': { duration: '15 Days', price: '₹249' },
  '30d': { duration: '30 Days', price: '₹399' },
};

const CATEGORY_META: Record<string, { name: string; codePrefix: string }> = {
  'cat-free-fire': { name: 'Free Fire Webs', codePrefix: 'FF' },
  'cat-bgmi': { name: 'BGMI Webs', codePrefix: 'BG' },
  'cat-flipkart': { name: 'Flipkart Webs', codePrefix: 'FK' },
  'cat-meesho': { name: 'Meesho Webs', codePrefix: 'MS' },
};

const ALLOWED_THEME_IDS = new Set([
  'theme-ff-obsidian',
  'theme-ff-eclipse',
  'theme-ff-shadow',
  'theme-ff-monolith',
  'theme-ff-apex',
  'theme-bgmi-vanguard',
  'theme-bgmi-tactical',
  'theme-fk-prime',
  'theme-fk-deal',
  'theme-ms-pro',
  'theme-ms-hub',
]);

// Lightweight per-IP rate limit (max 20 requests per minute for sensitive endpoints)
const requestBuckets = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string, maxRequests = 10): boolean {
  const now = Date.now();
  const windowMs = 60_000;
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

function getRequestBaseHost(req: express.Request): string {
  const configured = resolvePublicAppUrl();
  if (configured) {
    return configured.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  }
  const forwardedHost = req.headers['x-forwarded-host'];
  const rawHost =
    (Array.isArray(forwardedHost) ? forwardedHost[0] : forwardedHost) ||
    req.headers.host ||
    'localhost:3000';
  const cleaned = String(rawHost).split(',')[0].trim();
  return /^[a-zA-Z0-9.-]+(:\d{1,5})?$/.test(cleaned) ? cleaned : 'localhost:3000';
}

function isDateExpired(expiresAt: string): boolean {
  if (!expiresAt) return false;
  const parsed = Date.parse(expiresAt);
  if (Number.isNaN(parsed)) return false;
  const endOfDay = parsed + 24 * 60 * 60 * 1000;
  return Date.now() > endOfDay;
}

function buildProfileResponse(
  dbUser: ReturnType<typeof upsertTelegramUser>,
  role: 'admin' | 'user'
) {
  const hasActivePaidPlan =
    Boolean(dbUser.expiresAt) && !isDateExpired(dbUser.expiresAt) && dbUser.status === 'Active';

  return {
    username: dbUser.username,
    displayName: dbUser.displayName,
    telegramId: dbUser.telegramId,
    photoUrl: dbUser.photoUrl,
    connected: true,
    subscriptionTier: role === 'admin' || hasActivePaidPlan ? 'Pro' : 'Free',
    subscriptionExpiry:
      dbUser.expiresAt || (role === 'admin' ? 'Unlimited' : 'No active plan'),
    joinedDate: dbUser.joinedDate,
    region: process.env.RAILWAY_REPLICA_REGION || 'Asia-East Node',
    twoFactorEnabled: true,
    activeSessions: 1,
    role,
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '32kb' }));

  // Healthcheck for Railway
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      db: checkDatabaseHealth(),
      uptimeSeconds: Math.floor(process.uptime()),
    });
  });

  // Public category pricing catalog
  app.get('/api/pricing', (_req, res) => {
    res.json({ ok: true, pricing: getCategoryPricing() });
  });

  // Backwards-compatible alias for reading pricing
  app.get('/api/admin/pricing', (_req, res) => {
    res.json({ ok: true, pricing: getCategoryPricing() });
  });

  // Telegram Bot Webhook endpoint (verifies Telegram secret_token header)
  app.post('/api/telegram/webhook', async (req, res) => {
    const expectedSecret = getWebhookSecretToken();
    const receivedSecret = String(
      req.headers['x-telegram-bot-api-secret-token'] || ''
    );

    if (!expectedSecret) {
      res.status(403).json({ ok: false });
      return;
    }

    const a = Buffer.from(expectedSecret, 'utf8');
    const b = Buffer.from(receivedSecret, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      res.status(403).json({ ok: false });
      return;
    }

    try {
      await handleTelegramUpdate(req.body as TelegramUpdate);
    } catch {
      // Acknowledge update so Telegram does not retry indefinitely
    }
    res.json({ ok: true });
  });

  // Telegram Mini App Authentication & Auto-Registration
  app.post('/api/auth/telegram', (req, res) => {
    const botToken = getBotToken();
    const adminIds = getAdminIds();
    const body = req.body as { initData?: unknown } | undefined;
    const initData = typeof body?.initData === 'string' ? body.initData.trim() : '';

    // Strict cryptographic Telegram verification when BOT_TOKEN is configured
    if (botToken) {
      if (!initData) {
        res.status(401).json({
          ok: false,
          requiresTelegram: true,
          error:
            'Please open this app inside your Telegram Bot Mini App so your account can be verified automatically.',
        });
        return;
      }

      const verifiedUser = verifyTelegramInitData(initData, botToken);
      if (!verifiedUser) {
        res.status(401).json({
          ok: false,
          requiresTelegram: true,
          error:
            'Invalid or expired Telegram session. Please close and reopen the Mini App from Telegram.',
        });
        return;
      }

      const dbUser = upsertTelegramUser({
        telegramId: verifiedUser.id,
        displayName: verifiedUser.displayName,
        username: verifiedUser.username,
        photoUrl: verifiedUser.photoUrl,
      });

      const role: 'admin' | 'user' = isTelegramAdmin(verifiedUser.id)
        ? 'admin'
        : 'user';

      if (dbUser.status === 'Blocked' && role !== 'admin') {
        res.status(403).json({
          ok: false,
          blocked: true,
          error: 'Your account has been suspended by the administrator.',
        });
        return;
      }

      const token = signSessionToken(verifiedUser.id, role);
      const profile = buildProfileResponse(dbUser, role);
      const baseHost = getRequestBaseHost(req);

      res.json({
        ok: true,
        mode: 'telegram',
        token,
        profile,
        pricing: getCategoryPricing(),
        websites: listWebsitesForTelegramId(verifiedUser.id),
        stats: getUserStats(verifiedUser.id, baseHost),
        notifiedCategoryIds: getNotifiedCategoryIds(verifiedUser.id),
        adminConfigured: adminIds.length > 0,
      });
      return;
    }

    // Preview fallback ONLY when BOT_TOKEN is not yet configured in non-production preview
    if (process.env.NODE_ENV !== 'production') {
      const previewTelegramId = getPrimaryAdminId() || '100000000';
      const dbUser = upsertTelegramUser({
        telegramId: previewTelegramId,
        displayName: 'Local Preview Admin',
        username: '@preview_admin',
      });

      const token = signSessionToken(previewTelegramId, 'admin');
      const profile = buildProfileResponse(dbUser, 'admin');
      const baseHost = getRequestBaseHost(req);

      res.json({
        ok: true,
        mode: 'preview',
        token,
        profile,
        pricing: getCategoryPricing(),
        websites: listWebsitesForTelegramId(previewTelegramId),
        stats: getUserStats(previewTelegramId, baseHost),
        notifiedCategoryIds: getNotifiedCategoryIds(previewTelegramId),
        adminConfigured: adminIds.length > 0,
      });
      return;
    }

    res.status(503).json({
      ok: false,
      requiresTelegram: true,
      error: 'Server is missing BOT_TOKEN environment variable.',
    });
  });

  // Authenticated User Data (websites, real stats, profile)
  app.get('/api/me/overview', requireAuth, (req: AuthenticatedRequest, res) => {
    const session = req.session!;
    const dbUser = getUserByTelegramId(session.telegramId);
    if (!dbUser) {
      res.status(404).json({ ok: false, error: 'User record not found.' });
      return;
    }

    const baseHost = getRequestBaseHost(req);
    res.json({
      ok: true,
      profile: buildProfileResponse(dbUser, session.role),
      websites: listWebsitesForTelegramId(session.telegramId),
      stats: getUserStats(session.telegramId, baseHost),
      notifiedCategoryIds: getNotifiedCategoryIds(session.telegramId),
      pricing: getCategoryPricing(),
    });
  });

  // Apply theme to a website (owner or admin only)
  app.patch(
    '/api/websites/:id/theme',
    requireAuth,
    (req: AuthenticatedRequest, res) => {
      const session = req.session!;
      const websiteId = sanitizeText(req.params.id, 64);
      const body = req.body as { themeId?: unknown } | undefined;
      const themeId = sanitizeText(body?.themeId, 64);

      if (!ALLOWED_THEME_IDS.has(themeId)) {
        res.status(400).json({ ok: false, error: 'Invalid theme selected.' });
        return;
      }

      const site = getWebsiteById(websiteId);
      if (!site) {
        res.status(404).json({ ok: false, error: 'Website not found.' });
        return;
      }

      const isOwner =
        site.ownerTelegramId === session.telegramId ||
        site.ownerId === `usr-${session.telegramId}`;

      if (!isOwner && session.role !== 'admin') {
        res.status(403).json({
          ok: false,
          error: 'You do not have permission to edit this website.',
        });
        return;
      }

      const updated = updateWebsiteTheme(websiteId, themeId);
      res.json({ ok: true, website: updated });
    }
  );

  // Toggle "Notify Me" on a category
  app.post(
    '/api/me/notify-category',
    requireAuth,
    (req: AuthenticatedRequest, res) => {
      const session = req.session!;
      const body = req.body as { categoryId?: unknown } | undefined;
      const categoryId = sanitizeText(body?.categoryId, 64);
      if (!(categoryId in CATEGORY_META)) {
        res.status(400).json({ ok: false, error: 'Invalid category.' });
        return;
      }

      const subscribed = toggleCategoryNotification(session.telegramId, categoryId);
      res.json({
        ok: true,
        subscribed,
        notifiedCategoryIds: getNotifiedCategoryIds(session.telegramId),
      });
    }
  );

  // Subscription purchase request -> sends notification directly to ADMIN_ID via BOT_TOKEN
  app.post(
    '/api/subscription-request',
    requireAuth,
    async (req: AuthenticatedRequest, res) => {
      const clientIp = req.ip || 'unknown';
      if (isRateLimited(clientIp, 6)) {
        res.status(429).json({
          ok: false,
          error: 'Too many requests. Please wait a minute before trying again.',
        });
        return;
      }

      const session = req.session!;
      const body = req.body as Record<string, unknown> | undefined;
      const planId = typeof body?.planId === 'string' ? body.planId : '';
      const plan = PLAN_CATALOG[planId];

      if (!plan) {
        res.status(400).json({ ok: false, error: 'Invalid subscription plan.' });
        return;
      }

      const dbUser = getUserByTelegramId(session.telegramId);
      const displayName = dbUser?.displayName || sanitizeText(body?.displayName, 64) || 'Unknown User';
      const username = dbUser?.username || sanitizeText(body?.username, 64) || 'N/A';
      const telegramId = session.telegramId;

      const botToken = getBotToken();
      const adminIds = getAdminIds();

      if (!botToken || adminIds.length === 0) {
        res.status(503).json({
          ok: false,
          configured: false,
          error:
            'Telegram bot is not configured yet. Set BOT_TOKEN and ADMIN_ID in Railway Variables.',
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

      let delivered = false;
      for (const adminChatId of adminIds) {
        const sent = await sendTelegramMessage(adminChatId, messageText);
        if (sent) delivered = true;
      }

      if (!delivered) {
        res.status(502).json({
          ok: false,
          error:
            'Telegram rejected the message. Verify BOT_TOKEN, ADMIN_ID, and make sure you pressed /start on the bot.',
        });
        return;
      }

      res.json({
        ok: true,
        plan: plan.duration,
        price: plan.price,
      });
    }
  );

  // ================= ADMIN-ONLY PROTECTED ROUTES =================

  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    res.json({
      ok: true,
      users: listAllUsers(),
      websites: listAllWebsites(),
      broadcasts: listBroadcasts(20),
      pricing: getCategoryPricing(),
    });
  });

  app.get('/api/admin/system-status', requireAdmin, (_req, res) => {
    const botConfigured = Boolean(getBotToken());
    const dbOk = checkDatabaseHealth();
    res.json({
      ok: true,
      status: {
        serverOnline: true,
        uptimeSeconds: Math.floor(process.uptime()),
        databaseStatus: dbOk ? 'Connected' : 'Error',
        telegramBotConfigured: botConfigured,
        checkedAt: new Date().toISOString(),
      },
    });
  });

  app.post('/api/admin/websites', requireAdmin, (req: AuthenticatedRequest, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const name = sanitizeText(body?.name, 64);
    const rawSlug = sanitizeText(body?.domainPrefix, 40)
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '');
    const themeId = sanitizeText(body?.themeId, 64);
    const categoryId = sanitizeText(body?.categoryId, 64);
    const ownerId = sanitizeText(body?.ownerId, 64);

    if (!name || !rawSlug) {
      res.status(400).json({ ok: false, error: 'Website name and URL path are required.' });
      return;
    }
    if (!(categoryId in CATEGORY_META)) {
      res.status(400).json({ ok: false, error: 'Invalid category.' });
      return;
    }
    if (!ALLOWED_THEME_IDS.has(themeId)) {
      res.status(400).json({ ok: false, error: 'Invalid theme.' });
      return;
    }

    const catMeta = CATEGORY_META[categoryId];
    const assignedUser = ownerId ? getUserById(ownerId) : null;
    const fallbackAdmin = getUserByTelegramId(req.session!.telegramId);
    const owner = assignedUser || fallbackAdmin;

    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const uniqueCode = `AX-${catMeta.codePrefix}-${randomNum}`;
    const today = new Date().toISOString().slice(0, 10);
    const expiresAt = owner?.expiresAt || computeExtendedExpiry(today, 30);
    const baseHost = getRequestBaseHost(req);

    const created = createWebsite({
      uniqueCode,
      slug: rawSlug,
      name,
      categoryId,
      categoryName: catMeta.name,
      domain: `${baseHost}/u/${rawSlug}`,
      appliedThemeId: themeId,
      expiresAt,
      ownerId: owner?.id,
      ownerTelegramId: owner?.telegramId,
      ownerName: owner?.displayName,
      ownerUsername: owner?.username,
    });

    res.status(201).json({ ok: true, website: created });
  });

  app.post('/api/admin/users/:id/toggle-block', requireAdmin, (req, res) => {
    const userId = sanitizeText(req.params.id, 64);
    const result = toggleBlockUser(userId);
    if (!result) {
      res.status(404).json({ ok: false, error: 'User not found.' });
      return;
    }
    res.json({
      ok: true,
      user: result.user,
      affectedSitesCount: result.affectedSitesCount,
      websites: listAllWebsites(),
    });
  });

  app.post('/api/admin/users/:id/extend', requireAdmin, (req, res) => {
    const userId = sanitizeText(req.params.id, 64);
    const body = req.body as { days?: unknown; categoryId?: unknown } | undefined;
    const days = Number(body?.days);
    const categoryId =
      typeof body?.categoryId === 'string' && body.categoryId in CATEGORY_META
        ? body.categoryId
        : undefined;

    if (!Number.isFinite(days) || days < 1 || days > 3650) {
      res.status(400).json({ ok: false, error: 'Invalid extension days.' });
      return;
    }

    const catLabel = categoryId ? CATEGORY_META[categoryId].name : undefined;
    const updatedUser = extendUserSubscription(
      userId,
      Math.round(days),
      categoryId,
      catLabel
    );

    if (!updatedUser) {
      res.status(404).json({ ok: false, error: 'User not found.' });
      return;
    }

    res.json({
      ok: true,
      user: updatedUser,
      websites: listAllWebsites(),
    });
  });

  app.post('/api/admin/pricing', requireAdmin, (req, res) => {
    const body = req.body as { pricing?: Record<string, unknown> } | undefined;
    const incoming = body?.pricing;

    if (!incoming || typeof incoming !== 'object') {
      res.status(400).json({ ok: false, error: 'Invalid pricing payload.' });
      return;
    }

    const sanitized: Record<string, number> = {};
    for (const key of Object.keys(CATEGORY_META)) {
      if (key in incoming) {
        const parsed = Number(incoming[key]);
        if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100000) {
          res.status(400).json({
            ok: false,
            error: `Invalid price for ${key}. Must be between 0 and 100000.`,
          });
          return;
        }
        sanitized[key] = Math.round(parsed);
      }
    }

    const pricing = updateCategoryPricing(sanitized);
    res.json({ ok: true, pricing });
  });

  app.post('/api/admin/broadcast', requireAdmin, async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (isRateLimited(clientIp, 6)) {
      res.status(429).json({
        ok: false,
        error: 'Too many requests. Please wait a minute before broadcasting again.',
      });
      return;
    }

    const body = req.body as
      | { message?: unknown; audience?: unknown }
      | undefined;

    const rawMessage = typeof body?.message === 'string' ? body.message.trim() : '';
    const message = rawMessage.slice(0, 1000);
    if (!message) {
      res.status(400).json({ ok: false, error: 'Broadcast message cannot be empty.' });
      return;
    }

    const audience: 'all' | 'active' = body?.audience === 'active' ? 'active' : 'all';
    const allUsers = listAllUsers();
    const targetUsers =
      audience === 'active'
        ? allUsers.filter((u) => u.status === 'Active')
        : allUsers;

    const recipientIds = targetUsers
      .map((u) => u.telegramId)
      .filter((id) => /^\d{3,20}$/.test(id));

    const botToken = getBotToken();
    const primaryAdmin = getPrimaryAdminId();
    const sentAtLabel = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    if (!botToken) {
      const saved = saveBroadcast({
        message,
        audience,
        recipientCount: recipientIds.length,
        sentAt: sentAtLabel,
        deliveryMode: 'queued',
      });
      res.json({
        ok: true,
        deliveryMode: 'queued',
        deliveredCount: recipientIds.length,
        audience,
        record: saved,
        notice:
          'Broadcast recorded. Add BOT_TOKEN in Railway Variables to deliver directly via Telegram Bot API.',
      });
      return;
    }

    const targets =
      recipientIds.length > 0 ? recipientIds : primaryAdmin ? [primaryAdmin] : [];
    let deliveredCount = 0;

    await Promise.all(
      targets.map(async (chatId) => {
        const ok = await sendTelegramMessage(
          chatId,
          `AeroX Webs Announcement\n\n${message}`
        );
        if (ok) deliveredCount += 1;
      })
    );

    const saved = saveBroadcast({
      message,
      audience,
      recipientCount: deliveredCount,
      sentAt: sentAtLabel,
      deliveryMode: 'telegram',
    });

    res.json({
      ok: true,
      deliveryMode: 'telegram',
      deliveredCount,
      audience,
      record: saved,
    });
  });

  // ================= PUBLIC HOSTED WEBSITES (/u/:slug) =================
  app.get('/u/:slug', (req, res) => {
    const slug = sanitizeText(req.params.slug, 64).toLowerCase();
    const site = getWebsiteBySlug(slug);

    if (!site) {
      res.status(404).type('html').send(renderUnavailablePage('not-found'));
      return;
    }

    const owner = site.ownerTelegramId
      ? getUserByTelegramId(site.ownerTelegramId)
      : site.ownerId
        ? getUserById(site.ownerId)
        : null;

    if (site.status === 'Suspended' || owner?.status === 'Blocked') {
      res.status(403).type('html').send(renderUnavailablePage('suspended'));
      return;
    }

    if (site.status === 'Expired' || isDateExpired(site.expiresAt)) {
      res.status(403).type('html').send(renderUnavailablePage('expired'));
      return;
    }

    recordWebsiteVisit(site.id);
    const updated = getWebsiteById(site.id) || site;
    res.status(200).type('html').send(renderPublicWebsiteHtml(updated));
  });

  // ================= FRONTEND SERVING (DEV VITE / PROD DIST) =================
  const distPath = path.resolve(process.cwd(), 'dist');
  const hasBuiltDist = fs.existsSync(path.join(distPath, 'index.html'));
  const isProdMode =
    process.env.NODE_ENV === 'production' ||
    Boolean(process.env.RAILWAY_ENVIRONMENT) ||
    Boolean(process.env.RAILWAY_PUBLIC_DOMAIN);

  if (!isProdMode) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (hasBuiltDist) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    app.get('*', (_req, res) => {
      res
        .status(503)
        .send('Frontend build missing. Run npm run build before starting.');
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    const publicUrl = resolvePublicAppUrl() || '(not set)';
    console.log(
      `AeroX Webs server listening on http://0.0.0.0:${PORT} (mode=${isProdMode ? 'production' : 'dev'}, appUrl=${publicUrl}, bot=${Boolean(getBotToken())}, admins=${getAdminIds().length})`
    );
    void initTelegramBotIntegration().catch((err) => {
      console.error('Telegram bot init warning:', err);
    });
  });

  const shutdown = (signal: string) => {
    console.log(`Received ${signal}, shutting down cleanly...`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 5000).unref();
  };
  process.once('SIGTERM', () => shutdown('SIGTERM'));
  process.once('SIGINT', () => shutdown('SIGINT'));
}

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled promise rejection:', reason);
});

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
