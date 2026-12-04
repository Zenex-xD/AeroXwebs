import { getBotToken, getWebhookSecretToken, isTelegramAdmin } from './auth.ts';
import { upsertTelegramUser } from './db.ts';

export interface TelegramUpdate {
  update_id?: number;
  message?: {
    message_id?: number;
    text?: string;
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
  replyMarkup?: Record<string, unknown>
): Promise<boolean> {
  const botToken = getBotToken();
  if (!botToken || !chatId) return false;

  try {
    const payload: Record<string, unknown> = {
      chat_id: chatId,
      text,
    };
    if (replyMarkup) {
      payload.reply_markup = replyMarkup;
    }

    const res = await fetch(
      `https://api.telegram.org/bot${encodeURIComponent(botToken)}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    );
    return res.ok;
  } catch {
    return false;
  }
}

export async function handleTelegramUpdate(update: TelegramUpdate): Promise<void> {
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
  if (text.startsWith('/start') || text.startsWith('/app')) {
    const appUrl = resolvePublicAppUrl();
    const isAdmin = isTelegramAdmin(telegramId);
    const greeting = isAdmin
      ? `Welcome back, Admin ${displayName}!\n\nTap below to open the AeroX Webs Admin Control Panel.`
      : `Welcome to AeroX Webs, ${displayName}!\n\nYour Telegram account has been registered. Open the Mini App below to explore themes, manage websites, and track live visits.`;

    const replyMarkup = appUrl
      ? {
          inline_keyboard: [
            [
              {
                text: isAdmin ? 'Open Admin Panel' : 'Open AeroX Webs',
                web_app: { url: appUrl },
              },
            ],
          ],
        }
      : undefined;

    await sendTelegramMessage(telegramId, greeting, replyMarkup);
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
          `https://api.telegram.org/bot${encodeURIComponent(botToken)}/getUpdates?timeout=25&offset=${offset}`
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
            allowed_updates: ['message'],
          }),
        }
      );

      if (whRes.ok) {
        console.log('Telegram bot webhook registered successfully.');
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
