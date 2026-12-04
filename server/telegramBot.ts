import { getBotToken, getWebhookSecretToken, isTelegramAdmin } from './auth.ts';
import {
  getCategoryPricing,
  getSavedCustomEmojis,
  getUserByTelegramId,
  listAllUsers,
  listAllWebsites,
  listWebsitesForTelegramId,
  setSavedCustomEmojis,
  upsertTelegramUser,
  type SavedCustomEmoji,
} from './db.ts';

interface TelegramMessageEntity {
  type?: string;
  offset?: number;
  length?: number;
  custom_emoji_id?: string;
}

export interface TelegramUpdate {
  update_id?: number;
  message?: {
    message_id?: number;
    text?: string;
    entities?: TelegramMessageEntity[];
    chat?: {
      id?: number | string;
      type?: string;
    };
    from?: {
      id?: number | string;
      first_name?: string;
      last_name?: string;
      username?: string;
      is_bot?: boolean;
    };
  };
  callback_query?: {
    id?: string;
    data?: string;
    from?: {
      id?: number | string;
      first_name?: string;
      last_name?: string;
      username?: string;
      is_bot?: boolean;
    };
    message?: {
      chat?: {
        id?: number | string;
      };
    };
  };
}

// Default Telegram custom emoji tags with clean native emoji fallbacks
const DEFAULT_PREMIUM_EMOJI: Record<string, SavedCustomEmoji> = {
  sparkle: { id: '5472055112702629499', fallback: '✨' },
  bolt: { id: '5456140674028019486', fallback: '⚡' },
  crown: { id: '5210952531676504517', fallback: '👑' },
  rocket: { id: '5445284980978621387', fallback: '🚀' },
  globe: { id: '5447410659077661506', fallback: '🌐' },
  chart: { id: '5231200819986047254', fallback: '📊' },
  check: { id: '5206607081334906820', fallback: '✅' },
  gem: { id: '5427168083074628963', fallback: '💎' },
  fire: { id: '5424972470023104089', fallback: '🔥' },
  shield: { id: '5429651785390968074', fallback: '🛡️' },
};

const SLOT_ORDER = [
  'crown',
  'sparkle',
  'bolt',
  'fire',
  'gem',
  'chart',
  'rocket',
  'check',
  'globe',
  'shield',
] as const;

function getEmojiPalette(): Record<string, SavedCustomEmoji> {
  const saved = getSavedCustomEmojis();
  const palette: Record<string, SavedCustomEmoji> = { ...DEFAULT_PREMIUM_EMOJI };
  if (saved.length > 0) {
    SLOT_ORDER.forEach((slot, idx) => {
      const custom = saved[idx % saved.length];
      if (custom?.id) {
        palette[slot] = custom;
      }
    });
  }
  return palette;
}

function pe(
  palette: Record<string, SavedCustomEmoji>,
  key: keyof typeof DEFAULT_PREMIUM_EMOJI
): string {
  const item = palette[key] || DEFAULT_PREMIUM_EMOJI[key];
  const safeFallback = escapeTelegramHtml(item.fallback || '✨');
  if (!/^\d+$/.test(item.id)) {
    return safeFallback;
  }
  return `<tg-emoji emoji-id="${item.id}">${safeFallback}</tg-emoji>`;
}

function stripCustomEmojiTags(html: string): string {
  return html.replace(/<tg-emoji\b[^>]*>([\s\S]*?)<\/tg-emoji>/gi, '$1');
}

function stripButtonCustomEmojis(
  replyMarkup?: Record<string, unknown>
): Record<string, unknown> | undefined {
  if (!replyMarkup || !Array.isArray(replyMarkup.inline_keyboard)) {
    return replyMarkup;
  }
  return {
    ...replyMarkup,
    inline_keyboard: replyMarkup.inline_keyboard.map((row) =>
      Array.isArray(row)
        ? row.map((btn) => {
            if (!btn || typeof btn !== 'object') return btn;
            const copy = { ...(btn as Record<string, unknown>) };
            delete copy.icon_custom_emoji_id;
            return copy;
          })
        : row
    ),
  };
}

export function escapeTelegramHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function resolvePublicAppUrl(): string {
  const configured = process.env.APP_URL?.trim();
  if (configured && /^https:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, '');
  }
  const railwayDomain = process.env.RAILWAY_PUBLIC_DOMAIN?.trim();
  if (railwayDomain) {
    const clean = railwayDomain.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
    if (clean) return `https://${clean}`;
  }
  return '';
}

export async function sendTelegramMessage(
  chatId: string,
  text: string,
  replyMarkup?: Record<string, unknown>,
  options?: { parseMode?: 'HTML' }
): Promise<boolean> {
  const botToken = getBotToken();
  if (!botToken || !chatId) return false;

  const sendOnce = async (
    messageText: string,
    markup?: Record<string, unknown>,
    parseMode?: 'HTML'
  ) => {
    const payload: Record<string, unknown> = {
      chat_id: chatId,
      text: messageText,
      disable_web_page_preview: true,
    };
    if (parseMode) {
      payload.parse_mode = parseMode;
    }
    if (markup) {
      payload.reply_markup = markup;
    }

    return fetch(
      `https://api.telegram.org/bot${encodeURIComponent(botToken)}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    );
  };

  try {
    const res = await sendOnce(text, replyMarkup, options?.parseMode);
    if (res.ok) return true;

    const errBody = await res.text().catch(() => '');
    console.warn('[tg] sendMessage initial attempt rejected:', errBody.slice(0, 200));

    // Retry cleanly without custom emoji tags / button icon_custom_emoji_id while preserving full HTML formatting
    const fallbackHtml =
      options?.parseMode === 'HTML' ? stripCustomEmojiTags(text) : text;
    const fallbackMarkup = stripButtonCustomEmojis(replyMarkup);
    const retryRes = await sendOnce(
      fallbackHtml,
      fallbackMarkup,
      options?.parseMode
    );
    return retryRes.ok;
  } catch {
    return false;
  }
}

async function answerCallbackQuery(
  callbackQueryId: string,
  text?: string
): Promise<void> {
  const botToken = getBotToken();
  if (!botToken || !callbackQueryId) return;
  try {
    await fetch(
      `https://api.telegram.org/bot${encodeURIComponent(botToken)}/answerCallbackQuery`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          callback_query_id: callbackQueryId,
          text,
        }),
      }
    );
  } catch {
    // Ignore transient callback ack failure
  }
}

function buildStartMessage(params: {
  displayName: string;
  telegramId: string;
  isAdmin: boolean;
  userWebCount: number;
  totalUsers: number;
  activeSites: number;
}): string {
  const safeName = escapeTelegramHtml(params.displayName);
  const safeId = escapeTelegramHtml(params.telegramId);
  const p = getEmojiPalette();

  if (params.isAdmin) {
    return [
      `${pe(p, 'crown')} <b>AEROX WEBS · ADMIN PORTAL</b>`,
      ``,
      `Welcome back, <b>${safeName}</b> ${pe(p, 'sparkle')}`,
      ``,
      `<blockquote>${pe(p, 'shield')} <b>Role:</b> Owner / Administrator\n${pe(p, 'chart')} <b>Registered Users:</b> <code>${params.totalUsers}</code>\n${pe(p, 'globe')} <b>Active Live Sites:</b> <code>${params.activeSites}</code>\n${pe(p, 'check')} <b>Admin ID:</b> <code>${safeId}</code></blockquote>`,
      ``,
      `${pe(p, 'bolt')} <i>Deploy client websites, manage subscriptions, update global pricing, and send instant broadcasts right inside the Mini App.</i>`,
    ].join('\n');
  }

  return [
    `${pe(p, 'bolt')} <b>WELCOME TO AEROX WEBS</b> ${pe(p, 'sparkle')}`,
    ``,
    `Hey <b>${safeName}</b>, your account is now verified &amp; synced!`,
    ``,
    `<blockquote>${pe(p, 'fire')} <b>Free Fire &amp; BGMI</b> Esports Portals\n${pe(p, 'gem')} <b>Flipkart &amp; Meesho</b> Storefronts\n${pe(p, 'chart')} <b>Real-Time Analytics</b> &amp; Global Rank\n${pe(p, 'rocket')} <b>Instant Theme Switching</b> in 1 Tap</blockquote>`,
    ``,
    `${pe(p, 'check')} <b>Account ID:</b> <code>${safeId}</code>`,
    `${pe(p, 'globe')} <b>Active Websites:</b> <code>${params.userWebCount}</code>`,
    ``,
    `<i>Tap the button below to launch your AeroX Mini App control panel.</i>`,
  ].join('\n');
}

function buildStartKeyboard(appUrl: string, isAdmin: boolean) {
  const p = getEmojiPalette();
  const rows: Record<string, unknown>[][] = [];

  if (appUrl) {
    rows.push([
      {
        text: isAdmin ? 'Open Admin Panel' : 'Launch AeroX Webs',
        icon_custom_emoji_id: isAdmin ? p.crown.id : p.rocket.id,
        web_app: { url: appUrl },
      },
    ]);
  }

  rows.push([
    {
      text: 'My Status',
      icon_custom_emoji_id: p.chart.id,
      callback_data: 'my_status',
    },
    {
      text: 'Plans & Pricing',
      icon_custom_emoji_id: p.gem.id,
      callback_data: 'view_plans',
    },
  ]);

  return { inline_keyboard: rows };
}

function extractCustomEmojisFromMessage(
  text: string,
  entities?: TelegramMessageEntity[]
): SavedCustomEmoji[] {
  if (!text || !Array.isArray(entities)) return [];
  const extracted: SavedCustomEmoji[] = [];
  for (const entity of entities) {
    if (
      entity.type === 'custom_emoji' &&
      typeof entity.custom_emoji_id === 'string' &&
      typeof entity.offset === 'number' &&
      typeof entity.length === 'number'
    ) {
      const fallback = text.slice(entity.offset, entity.offset + entity.length).trim() || '✨';
      extracted.push({ id: entity.custom_emoji_id, fallback });
    }
  }
  return extracted;
}

export async function handleTelegramUpdate(update: TelegramUpdate): Promise<void> {
  // Handle inline button callbacks (My Status / Plans & Pricing)
  if (update?.callback_query) {
    const cq = update.callback_query;
    const from = cq.from;
    if (!from || from.is_bot || from.id === undefined) return;

    const telegramId = String(from.id).trim();
    if (!/^\d{3,20}$/.test(telegramId)) return;

    if (cq.id) {
      await answerCallbackQuery(cq.id);
    }

    const appUrl = resolvePublicAppUrl();
    const isAdmin = isTelegramAdmin(telegramId);
    const p = getEmojiPalette();

    if (cq.data === 'my_status') {
      const user = getUserByTelegramId(telegramId);
      const sites = listWebsitesForTelegramId(telegramId);
      const totalVisits = sites.reduce((sum, s) => sum + (s.totalVisits || 0), 0);

      const statusText = [
        `${pe(p, 'chart')} <b>YOUR AEROX ACCOUNT STATUS</b>`,
        ``,
        `<blockquote>${pe(p, 'check')} <b>Account:</b> ${escapeTelegramHtml(user?.displayName || from.first_name || 'User')}\n${pe(p, 'shield')} <b>Telegram ID:</b> <code>${escapeTelegramHtml(telegramId)}</code>\n${pe(p, 'gem')} <b>Plan:</b> ${escapeTelegramHtml(user?.activePlan || 'Free Tier')}\n${pe(p, 'globe')} <b>Websites:</b> <code>${sites.length}</code>\n${pe(p, 'fire')} <b>Total Visits:</b> <code>${totalVisits.toLocaleString('en-US')}</code></blockquote>`,
      ].join('\n');

      await sendTelegramMessage(
        telegramId,
        statusText,
        buildStartKeyboard(appUrl, isAdmin),
        { parseMode: 'HTML' }
      );
      return;
    }

    if (cq.data === 'view_plans') {
      const pricing = getCategoryPricing();
      const plansText = [
        `${pe(p, 'gem')} <b>AEROX WEBS · LIVE PRICING</b>`,
        ``,
        `<blockquote>${pe(p, 'fire')} <b>Free Fire Webs:</b> <code>₹${pricing['cat-free-fire']}/mo</code>\n${pe(p, 'bolt')} <b>BGMI Webs:</b> <code>₹${pricing['cat-bgmi']}/mo</code>\n${pe(p, 'rocket')} <b>Flipkart Webs:</b> <code>₹${pricing['cat-flipkart']}/mo</code>\n${pe(p, 'sparkle')} <b>Meesho Webs:</b> <code>₹${pricing['cat-meesho']}/mo</code></blockquote>`,
        ``,
        `<i>Open the Mini App -&gt; Profile -&gt; Subscription to request activation!</i>`,
      ].join('\n');

      await sendTelegramMessage(
        telegramId,
        plansText,
        buildStartKeyboard(appUrl, isAdmin),
        { parseMode: 'HTML' }
      );
      return;
    }
    return;
  }

  const msg = update?.message;
  const from = msg?.from;
  if (!msg || !from || from.is_bot || from.id === undefined) return;

  const telegramId = String(from.id).trim();
  if (!/^\d{3,20}$/.test(telegramId)) return;

  const displayName =
    [from.first_name, from.last_name].filter(Boolean).join(' ').trim() ||
    `User ${telegramId}`;
  const username = from.username
    ? `@${from.username.replace(/^@+/, '').trim()}`
    : `@tg_${telegramId}`;

  upsertTelegramUser({
    telegramId,
    displayName,
    username,
  });

  const text = (msg.text || '').trim();
  const isAdmin = isTelegramAdmin(telegramId);

  // Admin helper: /setemoji <paste Telegram Premium emojis> captures real custom_emoji_ids!
  if (isAdmin && text.startsWith('/setemoji')) {
    const found = extractCustomEmojisFromMessage(text, msg.entities);
    if (found.length === 0) {
      await sendTelegramMessage(
        telegramId,
        '<b>How to set Telegram Premium Emojis:</b>\n\nSend <code>/setemoji</code> followed by your Telegram Premium emojis (up to 10), e.g.:\n<code>/setemoji 👑 ✨ ⚡ 🔥 💎 📊 🚀 ✅ 🌐 🛡️</code>\n\n<i>Note: Telegram requires a Fragment collectible username or Premium bot upgrade for bots to render custom emojis.</i>',
        undefined,
        { parseMode: 'HTML' }
      );
      return;
    }

    const saved = setSavedCustomEmojis(found);
    const preview = saved
      .map((e) =>
        /^\d+$/.test(e.id)
          ? `<tg-emoji emoji-id="${e.id}">${escapeTelegramHtml(e.fallback)}</tg-emoji>`
          : escapeTelegramHtml(e.fallback)
      )
      .join(' ');

    await sendTelegramMessage(
      telegramId,
      `<b>Saved ${saved.length} Premium Emoji(s)!</b>\n\nPreview: ${preview}\n\nNow send /start to see them live.`,
      undefined,
      { parseMode: 'HTML' }
    );
    return;
  }

  if (text.startsWith('/start') || text.startsWith('/app')) {
    const appUrl = resolvePublicAppUrl();
    const userWebCount = listWebsitesForTelegramId(telegramId).length;
    const allUsers = isAdmin ? listAllUsers() : [];
    const activeSites = isAdmin
      ? listAllWebsites().filter((w) => w.status === 'Active').length
      : 0;

    const greetingHtml = buildStartMessage({
      displayName,
      telegramId,
      isAdmin,
      userWebCount,
      totalUsers: allUsers.length,
      activeSites,
    });

    await sendTelegramMessage(
      telegramId,
      greetingHtml,
      buildStartKeyboard(appUrl, isAdmin),
      { parseMode: 'HTML' }
    );
  }
}

let pollingActive = false;

async function startPollingLoop(): Promise<void> {
  if (pollingActive) return;
  const botToken = getBotToken();
  if (!botToken) return;

  pollingActive = true;
  let offset = 0;

  try {
    await fetch(
      `https://api.telegram.org/bot${encodeURIComponent(botToken)}/deleteWebhook`,
      { method: 'POST' }
    );
  } catch {
    // Ignore webhook cleanup error
  }

  const poll = async () => {
    while (pollingActive) {
      try {
        const res = await fetch(
          `https://api.telegram.org/bot${encodeURIComponent(botToken)}/getUpdates?timeout=25&offset=${offset}&allowed_updates=${encodeURIComponent(JSON.stringify(['message', 'callback_query']))}`
        );
        if (res.ok) {
          const data = (await res.json()) as {
            ok?: boolean;
            result?: TelegramUpdate[];
          };
          if (data.ok && Array.isArray(data.result)) {
            for (const update of data.result) {
              if (typeof update.update_id === 'number') {
                offset = Math.max(offset, update.update_id + 1);
              }
              await handleTelegramUpdate(update);
            }
          }
        } else {
          await new Promise((r) => setTimeout(r, 5000));
        }
      } catch {
        await new Promise((r) => setTimeout(r, 5000));
      }
    }
  };

  void poll();
}

export async function initTelegramBotIntegration(): Promise<void> {
  const botToken = getBotToken();
  if (!botToken) return;

  const appUrl = resolvePublicAppUrl();
  if (appUrl) {
    const webhookUrl = `${appUrl}/api/telegram/webhook`;
    const secretToken = getWebhookSecretToken();

    try {
      const whRes = await fetch(
        `https://api.telegram.org/bot${encodeURIComponent(botToken)}/setWebhook`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            url: webhookUrl,
            secret_token: secretToken,
            allowed_updates: ['message', 'callback_query'],
          }),
        }
      );

      if (whRes.ok) {
        console.log(`Telegram bot webhook registered for ${appUrl}`);
      } else {
        const err = await whRes.text().catch(() => '');
        console.warn('Telegram setWebhook warning:', err.slice(0, 200));
      }

      await fetch(
        `https://api.telegram.org/bot${encodeURIComponent(botToken)}/setChatMenuButton`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            menu_button: {
              type: 'web_app',
              text: 'Open AeroX',
              web_app: { url: appUrl },
            },
          }),
        }
      );
      return;
    } catch {
      // Fallback to polling if webhook setup fails
    }
  }

  await startPollingLoop();
}
