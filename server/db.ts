import fs from 'node:fs';
import path from 'node:path';

export interface DbUser {
  id: string;
  telegramId: string;
  displayName: string;
  username: string;
  photoUrl?: string;
  joinedDate: string;
  activePlan: string;
  allowedCategoryIds: string[];
  expiresAt: string;
  status: 'Active' | 'Blocked';
  createdAt?: string;
  updatedAt?: string;
}

export interface DbWebsite {
  id: string;
  uniqueCode: string;
  slug: string;
  name: string;
  categoryId: string;
  categoryName: string;
  domain: string;
  status: 'Active' | 'Suspended' | 'Expired';
  appliedThemeId: string;
  createdAt: string;
  expiresAt: string;
  ownerId?: string;
  ownerTelegramId?: string;
  ownerName?: string;
  ownerUsername?: string;
  totalVisits: number;
}

export interface DbBroadcast {
  id: string;
  message: string;
  audience: 'all' | 'active';
  recipientCount: number;
  sentAt: string;
  deliveryMode: 'telegram' | 'queued';
}

export interface DailyVisitPoint {
  day: string;
  date: string;
  visits: number;
}

export interface ComputedUserStats {
  webLink: string;
  uniqueCode: string;
  totalVisits: number;
  visitsToday: number;
  rank: number;
  totalRankedUsers: number;
  trend7Days: DailyVisitPoint[];
}

export interface SavedCustomEmoji {
  id: string;
  fallback: string;
}

interface StoreSchema {
  users: DbUser[];
  websites: DbWebsite[];
  websiteVisits: Record<string, Record<string, number>>;
  categoryPricing: Record<string, number>;
  broadcasts: DbBroadcast[];
  categoryNotifications: Record<string, string[]>;
  customEmojis: SavedCustomEmoji[];
}

const DEFAULT_PRICING: Record<string, number> = {
  'cat-free-fire': 499,
  'cat-bgmi': 599,
  'cat-flipkart': 799,
  'cat-meesho': 699,
};

function createEmptyStore(): StoreSchema {
  return {
    users: [],
    websites: [],
    websiteVisits: {},
    categoryPricing: { ...DEFAULT_PRICING },
    broadcasts: [],
    categoryNotifications: {},
    customEmojis: [],
  };
}

function resolveDataDir(): string {
  const configured = process.env.DATA_DIR?.trim();
  const preferred = configured
    ? path.resolve(configured)
    : path.resolve(process.cwd(), 'data');

  try {
    fs.mkdirSync(preferred, { recursive: true });
    return preferred;
  } catch {
    const fallback = path.resolve('/tmp', 'aerox-data');
    fs.mkdirSync(fallback, { recursive: true });
    return fallback;
  }
}

const dataDir = resolveDataDir();
const storePath = path.join(dataDir, 'aerox-db.json');

function loadStore(): StoreSchema {
  try {
    if (!fs.existsSync(storePath)) {
      return createEmptyStore();
    }
    const raw = fs.readFileSync(storePath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreSchema>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      websites: Array.isArray(parsed.websites) ? parsed.websites : [],
      websiteVisits:
        parsed.websiteVisits && typeof parsed.websiteVisits === 'object'
          ? parsed.websiteVisits
          : {},
      categoryPricing: {
        ...DEFAULT_PRICING,
        ...(parsed.categoryPricing && typeof parsed.categoryPricing === 'object'
          ? parsed.categoryPricing
          : {}),
      },
      broadcasts: Array.isArray(parsed.broadcasts) ? parsed.broadcasts : [],
      categoryNotifications:
        parsed.categoryNotifications &&
        typeof parsed.categoryNotifications === 'object'
          ? parsed.categoryNotifications
          : {},
      customEmojis: Array.isArray(parsed.customEmojis)
        ? parsed.customEmojis.filter(
            (e): e is SavedCustomEmoji =>
              Boolean(e) &&
              typeof e.id === 'string' &&
              typeof e.fallback === 'string'
          )
        : [],
    };
  } catch {
    return createEmptyStore();
  }
}

let store: StoreSchema = loadStore();

function persistStore(): void {
  try {
    const tmpPath = `${storePath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
    fs.renameSync(tmpPath, storePath);
  } catch (err) {
    console.error('Failed to persist store:', err);
  }
}

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatReadableDate(date: Date): string {
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function stripInternalUser(user: DbUser): DbUser {
  return {
    id: user.id,
    telegramId: user.telegramId,
    displayName: user.displayName,
    username: user.username,
    photoUrl: user.photoUrl,
    joinedDate: user.joinedDate,
    activePlan: user.activePlan,
    allowedCategoryIds: [...user.allowedCategoryIds],
    expiresAt: user.expiresAt,
    status: user.status,
  };
}

export function checkDatabaseHealth(): boolean {
  try {
    return Boolean(store && Array.isArray(store.users));
  } catch {
    return false;
  }
}

export function upsertTelegramUser(input: {
  telegramId: string;
  displayName: string;
  username: string;
  photoUrl?: string;
}): DbUser {
  const nowIso = new Date().toISOString();
  const existingIndex = store.users.findIndex(
    (u) => u.telegramId === input.telegramId
  );

  if (existingIndex >= 0) {
    const current = store.users[existingIndex];
    const updated: DbUser = {
      ...current,
      displayName: input.displayName,
      username: input.username,
      photoUrl: input.photoUrl ?? current.photoUrl,
      updatedAt: nowIso,
    };
    store.users[existingIndex] = updated;
    persistStore();
    return stripInternalUser(updated);
  }

  const created: DbUser = {
    id: `usr-${input.telegramId}`,
    telegramId: input.telegramId,
    displayName: input.displayName,
    username: input.username,
    photoUrl: input.photoUrl,
    joinedDate: formatReadableDate(new Date()),
    activePlan: 'Free Tier',
    allowedCategoryIds: [],
    expiresAt: '',
    status: 'Active',
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  store.users.unshift(created);
  persistStore();
  return stripInternalUser(created);
}

export function getUserByTelegramId(telegramId: string): DbUser | null {
  const found = store.users.find((u) => u.telegramId === telegramId);
  return found ? stripInternalUser(found) : null;
}

export function getUserById(userId: string): DbUser | null {
  const found = store.users.find((u) => u.id === userId);
  return found ? stripInternalUser(found) : null;
}

export function listAllUsers(): DbUser[] {
  return store.users.map(stripInternalUser);
}

export function toggleBlockUser(userId: string): {
  user: DbUser;
  affectedSitesCount: number;
} | null {
  const idx = store.users.findIndex((u) => u.id === userId);
  if (idx < 0) return null;

  const user = store.users[idx];
  const nextStatus: DbUser['status'] =
    user.status === 'Blocked' ? 'Active' : 'Blocked';
  const nextSiteStatus: DbWebsite['status'] =
    nextStatus === 'Blocked' ? 'Suspended' : 'Active';

  store.users[idx] = {
    ...user,
    status: nextStatus,
    updatedAt: new Date().toISOString(),
  };

  let affectedSitesCount = 0;
  store.websites = store.websites.map((site) => {
    if (site.ownerId === userId || site.ownerTelegramId === user.telegramId) {
      affectedSitesCount += 1;
      return { ...site, status: nextSiteStatus };
    }
    return site;
  });

  persistStore();
  return {
    user: stripInternalUser(store.users[idx]),
    affectedSitesCount,
  };
}

export function computeExtendedExpiry(
  currentExpiry: string,
  daysToAdd: number
): string {
  const now = new Date();
  const parsed = Date.parse(currentExpiry);
  const baseDate =
    !Number.isNaN(parsed) && parsed > now.getTime() ? new Date(parsed) : now;
  const nextDate = new Date(baseDate.getTime() + daysToAdd * 24 * 60 * 60 * 1000);
  return nextDate.toISOString().slice(0, 10);
}

export function extendUserSubscription(
  userId: string,
  days: number,
  categoryId?: string,
  categoryLabel?: string
): DbUser | null {
  const idx = store.users.findIndex((u) => u.id === userId);
  if (idx < 0) return null;

  const user = store.users[idx];
  const newExpiry = computeExtendedExpiry(user.expiresAt, days);
  const durationLabel = days === 365 ? '1 Year' : `${days} Days`;
  const existingBase =
    user.activePlan && user.activePlan !== 'Free Tier'
      ? user.activePlan.split('·')[0].trim()
      : 'Pro Plan';
  const planLabel = categoryLabel
    ? `${categoryLabel.replace(' Webs', '')} · ${durationLabel}`
    : `${existingBase} · ${durationLabel}`;

  const allowedCats =
    categoryId && !user.allowedCategoryIds.includes(categoryId)
      ? [...user.allowedCategoryIds, categoryId]
      : [...user.allowedCategoryIds];

  store.users[idx] = {
    ...user,
    status: 'Active',
    expiresAt: newExpiry,
    activePlan: planLabel,
    allowedCategoryIds: allowedCats,
    updatedAt: new Date().toISOString(),
  };

  store.websites = store.websites.map((site) => {
    if (site.ownerId === userId || site.ownerTelegramId === user.telegramId) {
      return { ...site, status: 'Active', expiresAt: newExpiry };
    }
    return site;
  });

  persistStore();
  return stripInternalUser(store.users[idx]);
}

export function listAllWebsites(): DbWebsite[] {
  return store.websites.map((w) => ({ ...w }));
}

export function listWebsitesForTelegramId(telegramId: string): DbWebsite[] {
  return store.websites
    .filter(
      (w) =>
        w.ownerTelegramId === telegramId || w.ownerId === `usr-${telegramId}`
    )
    .map((w) => ({ ...w }));
}

export function getWebsiteById(websiteId: string): DbWebsite | null {
  const found = store.websites.find((w) => w.id === websiteId);
  return found ? { ...found } : null;
}

export function getWebsiteBySlug(slug: string): DbWebsite | null {
  const found = store.websites.find((w) => w.slug === slug);
  return found ? { ...found } : null;
}

export function createWebsite(input: {
  uniqueCode: string;
  slug: string;
  name: string;
  categoryId: string;
  categoryName: string;
  domain: string;
  appliedThemeId: string;
  expiresAt: string;
  ownerId?: string;
  ownerTelegramId?: string;
  ownerName?: string;
  ownerUsername?: string;
}): DbWebsite {
  const id = `web-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
  const createdAt = todayIsoDate();

  let finalSlug = input.slug;
  let finalDomain = input.domain;
  if (getWebsiteBySlug(finalSlug)) {
    const suffix = Math.floor(100 + Math.random() * 900);
    finalSlug = `${input.slug}-${suffix}`;
    finalDomain = input.domain.replace(new RegExp(`${input.slug}$`), finalSlug);
  }

  const created: DbWebsite = {
    id,
    uniqueCode: input.uniqueCode,
    slug: finalSlug,
    name: input.name,
    categoryId: input.categoryId,
    categoryName: input.categoryName,
    domain: finalDomain,
    status: 'Active',
    appliedThemeId: input.appliedThemeId,
    createdAt,
    expiresAt: input.expiresAt,
    ownerId: input.ownerId,
    ownerTelegramId: input.ownerTelegramId,
    ownerName: input.ownerName,
    ownerUsername: input.ownerUsername,
    totalVisits: 0,
  };

  store.websites.unshift(created);
  persistStore();
  return { ...created };
}

export function updateWebsiteTheme(
  websiteId: string,
  themeId: string
): DbWebsite | null {
  const idx = store.websites.findIndex((w) => w.id === websiteId);
  if (idx < 0) return null;

  store.websites[idx] = {
    ...store.websites[idx],
    appliedThemeId: themeId,
  };
  persistStore();
  return { ...store.websites[idx] };
}

export function recordWebsiteVisit(websiteId: string): void {
  const idx = store.websites.findIndex((w) => w.id === websiteId);
  if (idx < 0) return;

  const dateKey = todayIsoDate();
  store.websites[idx] = {
    ...store.websites[idx],
    totalVisits: (store.websites[idx].totalVisits || 0) + 1,
  };

  if (!store.websiteVisits[websiteId]) {
    store.websiteVisits[websiteId] = {};
  }
  store.websiteVisits[websiteId][dateKey] =
    (store.websiteVisits[websiteId][dateKey] || 0) + 1;

  persistStore();
}

export function getUserStats(
  telegramId: string,
  baseHost: string
): ComputedUserStats {
  const userSites = listWebsitesForTelegramId(telegramId);
  const primarySite = userSites[0] || null;
  const totalVisits = userSites.reduce((sum, s) => sum + s.totalVisits, 0);

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const monthNames = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];

  const dateKeys: { iso: string; day: string; date: string }[] = [];
  const now = new Date();
  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date(now.getTime() - offset * 24 * 60 * 60 * 1000);
    const iso = d.toISOString().slice(0, 10);
    const day = dayNames[d.getUTCDay()];
    const date = `${String(d.getUTCDate()).padStart(2, '0')} ${monthNames[d.getUTCMonth()]}`;
    dateKeys.push({ iso, day, date });
  }

  const trend7Days: DailyVisitPoint[] = dateKeys.map((dk) => {
    let dayTotal = 0;
    for (const site of userSites) {
      dayTotal += store.websiteVisits[site.id]?.[dk.iso] || 0;
    }
    return {
      day: dk.day,
      date: dk.date,
      visits: dayTotal,
    };
  });

  const visitsToday = trend7Days[trend7Days.length - 1]?.visits || 0;

  const ranked = store.users
    .map((u) => {
      const visits = store.websites
        .filter(
          (w) => w.ownerTelegramId === u.telegramId || w.ownerId === u.id
        )
        .reduce((sum, w) => sum + (w.totalVisits || 0), 0);
      return { telegramId: u.telegramId, visits };
    })
    .sort((a, b) => b.visits - a.visits);

  const totalRankedUsers = Math.max(ranked.length, 1);
  const rankIndex = ranked.findIndex((r) => r.telegramId === telegramId);
  const rank = rankIndex >= 0 ? rankIndex + 1 : totalRankedUsers;

  const cleanHost = baseHost.replace(/^https?:\/\//, '').replace(/\/$/, '');
  const webLink = primarySite
    ? `https://${primarySite.domain}`
    : `https://${cleanHost}/u/your-web`;

  return {
    webLink,
    uniqueCode: primarySite?.uniqueCode || 'NOT-ACTIVE',
    totalVisits,
    visitsToday,
    rank,
    totalRankedUsers,
    trend7Days,
  };
}

export function getCategoryPricing(): Record<string, number> {
  return { ...DEFAULT_PRICING, ...store.categoryPricing };
}

export function updateCategoryPricing(
  updates: Record<string, number>
): Record<string, number> {
  for (const [catId, price] of Object.entries(updates)) {
    if (catId in DEFAULT_PRICING) {
      store.categoryPricing[catId] = Math.round(price);
    }
  }
  persistStore();
  return getCategoryPricing();
}

export function saveBroadcast(record: Omit<DbBroadcast, 'id'>): DbBroadcast {
  const id = `bc-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
  const saved: DbBroadcast = { id, ...record };
  store.broadcasts.unshift(saved);
  if (store.broadcasts.length > 100) {
    store.broadcasts = store.broadcasts.slice(0, 100);
  }
  persistStore();
  return { ...saved };
}

export function listBroadcasts(limit = 20): DbBroadcast[] {
  return store.broadcasts.slice(0, limit).map((b) => ({ ...b }));
}

export function getNotifiedCategoryIds(telegramId: string): string[] {
  return [...(store.categoryNotifications[telegramId] || [])];
}

export function toggleCategoryNotification(
  telegramId: string,
  categoryId: string
): boolean {
  const list = store.categoryNotifications[telegramId] || [];
  if (list.includes(categoryId)) {
    store.categoryNotifications[telegramId] = list.filter(
      (id) => id !== categoryId
    );
    persistStore();
    return false;
  }

  store.categoryNotifications[telegramId] = [...list, categoryId];
  persistStore();
  return true;
}

export function getSavedCustomEmojis(): SavedCustomEmoji[] {
  return store.customEmojis.map((e) => ({ ...e }));
}

export function setSavedCustomEmojis(emojis: SavedCustomEmoji[]): SavedCustomEmoji[] {
  store.customEmojis = emojis.slice(0, 12).map((e) => ({
    id: String(e.id).trim(),
    fallback: String(e.fallback).trim() || '✨',
  }));
  persistStore();
  return getSavedCustomEmojis();
}
