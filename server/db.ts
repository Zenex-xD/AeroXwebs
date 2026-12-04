import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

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

const DEFAULT_PRICING: Record<string, number> = {
  'cat-free-fire': 499,
  'cat-bgmi': 599,
  'cat-flipkart': 799,
  'cat-meesho': 699,
};

function resolveDataDir(): string {
  const configured = process.env.DATA_DIR?.trim();
  const dir = configured ? path.resolve(configured) : path.resolve(process.cwd(), 'data');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

const dataDir = resolveDataDir();
const dbPath = path.join(dataDir, 'aerox.db');
const db = new DatabaseSync(dbPath);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    telegram_id TEXT UNIQUE NOT NULL,
    display_name TEXT NOT NULL,
    username TEXT NOT NULL,
    photo_url TEXT DEFAULT '',
    joined_date TEXT NOT NULL,
    active_plan TEXT NOT NULL DEFAULT 'Free Tier',
    allowed_category_ids TEXT NOT NULL DEFAULT '[]',
    expires_at TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'Active',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS websites (
    id TEXT PRIMARY KEY,
    unique_code TEXT UNIQUE NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    category_id TEXT NOT NULL,
    category_name TEXT NOT NULL,
    domain TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Active',
    applied_theme_id TEXT NOT NULL,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    owner_id TEXT,
    owner_telegram_id TEXT,
    owner_name TEXT,
    owner_username TEXT,
    total_visits INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS website_visits (
    website_id TEXT NOT NULL,
    visit_date TEXT NOT NULL,
    visits INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (website_id, visit_date),
    FOREIGN KEY (website_id) REFERENCES websites(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS category_pricing (
    category_id TEXT PRIMARY KEY,
    monthly_price INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS broadcasts (
    id TEXT PRIMARY KEY,
    message TEXT NOT NULL,
    audience TEXT NOT NULL,
    recipient_count INTEGER NOT NULL,
    sent_at TEXT NOT NULL,
    delivery_mode TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS category_notifications (
    telegram_id TEXT NOT NULL,
    category_id TEXT NOT NULL,
    created_at TEXT NOT NULL,
    PRIMARY KEY (telegram_id, category_id)
  );
`);

// Seed default category pricing if missing
const insertPriceStmt = db.prepare(
  'INSERT OR IGNORE INTO category_pricing (category_id, monthly_price) VALUES (?, ?)'
);
for (const [catId, price] of Object.entries(DEFAULT_PRICING)) {
  insertPriceStmt.run(catId, price);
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

function parseCategoryIds(raw: unknown): string[] {
  if (typeof raw !== 'string') return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((v): v is string => typeof v === 'string')
      : [];
  } catch {
    return [];
  }
}

function mapUserRow(row: Record<string, unknown>): DbUser {
  return {
    id: String(row.id),
    telegramId: String(row.telegram_id),
    displayName: String(row.display_name),
    username: String(row.username),
    photoUrl: row.photo_url ? String(row.photo_url) : undefined,
    joinedDate: String(row.joined_date),
    activePlan: String(row.active_plan),
    allowedCategoryIds: parseCategoryIds(row.allowed_category_ids),
    expiresAt: String(row.expires_at || ''),
    status: row.status === 'Blocked' ? 'Blocked' : 'Active',
  };
}

function mapWebsiteRow(row: Record<string, unknown>): DbWebsite {
  const statusVal = String(row.status);
  const status: DbWebsite['status'] =
    statusVal === 'Suspended' || statusVal === 'Expired' ? statusVal : 'Active';

  return {
    id: String(row.id),
    uniqueCode: String(row.unique_code),
    slug: String(row.slug),
    name: String(row.name),
    categoryId: String(row.category_id),
    categoryName: String(row.category_name),
    domain: String(row.domain),
    status,
    appliedThemeId: String(row.applied_theme_id),
    createdAt: String(row.created_at),
    expiresAt: String(row.expires_at),
    ownerId: row.owner_id ? String(row.owner_id) : undefined,
    ownerTelegramId: row.owner_telegram_id ? String(row.owner_telegram_id) : undefined,
    ownerName: row.owner_name ? String(row.owner_name) : undefined,
    ownerUsername: row.owner_username ? String(row.owner_username) : undefined,
    totalVisits: Number(row.total_visits || 0),
  };
}

export function checkDatabaseHealth(): boolean {
  try {
    const row = db.prepare('SELECT 1 AS ok').get() as { ok?: number } | undefined;
    return row?.ok === 1;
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
  const existing = db
    .prepare('SELECT * FROM users WHERE telegram_id = ?')
    .get(input.telegramId) as Record<string, unknown> | undefined;

  if (existing) {
    db.prepare(
      `UPDATE users
       SET display_name = ?, username = ?, photo_url = ?, updated_at = ?
       WHERE telegram_id = ?`
    ).run(
      input.displayName,
      input.username,
      input.photoUrl ?? String(existing.photo_url || ''),
      nowIso,
      input.telegramId
    );

    const updated = db
      .prepare('SELECT * FROM users WHERE telegram_id = ?')
      .get(input.telegramId) as Record<string, unknown>;
    return mapUserRow(updated);
  }

  const newId = `usr-${input.telegramId}`;
  const joinedDate = formatReadableDate(new Date());
  db.prepare(
    `INSERT INTO users (
      id, telegram_id, display_name, username, photo_url,
      joined_date, active_plan, allowed_category_ids, expires_at,
      status, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    newId,
    input.telegramId,
    input.displayName,
    input.username,
    input.photoUrl || '',
    joinedDate,
    'Free Tier',
    '[]',
    '',
    'Active',
    nowIso,
    nowIso
  );

  const inserted = db
    .prepare('SELECT * FROM users WHERE telegram_id = ?')
    .get(input.telegramId) as Record<string, unknown>;
  return mapUserRow(inserted);
}

export function getUserByTelegramId(telegramId: string): DbUser | null {
  const row = db
    .prepare('SELECT * FROM users WHERE telegram_id = ?')
    .get(telegramId) as Record<string, unknown> | undefined;
  return row ? mapUserRow(row) : null;
}

export function getUserById(userId: string): DbUser | null {
  const row = db
    .prepare('SELECT * FROM users WHERE id = ?')
    .get(userId) as Record<string, unknown> | undefined;
  return row ? mapUserRow(row) : null;
}

export function listAllUsers(): DbUser[] {
  const rows = db
    .prepare('SELECT * FROM users ORDER BY created_at DESC')
    .all() as Record<string, unknown>[];
  return rows.map(mapUserRow);
}

export function toggleBlockUser(userId: string): {
  user: DbUser;
  affectedSitesCount: number;
} | null {
  const user = getUserById(userId);
  if (!user) return null;

  const nextStatus: DbUser['status'] = user.status === 'Blocked' ? 'Active' : 'Blocked';
  const nextSiteStatus: DbWebsite['status'] =
    nextStatus === 'Blocked' ? 'Suspended' : 'Active';
  const nowIso = new Date().toISOString();

  db.prepare('UPDATE users SET status = ?, updated_at = ? WHERE id = ?').run(
    nextStatus,
    nowIso,
    userId
  );

  const siteUpdate = db
    .prepare(
      'UPDATE websites SET status = ? WHERE owner_id = ? OR owner_telegram_id = ?'
    )
    .run(nextSiteStatus, userId, user.telegramId);

  const updated = getUserById(userId);
  if (!updated) return null;

  return {
    user: updated,
    affectedSitesCount: Number(siteUpdate.changes || 0),
  };
}

export function computeExtendedExpiry(currentExpiry: string, daysToAdd: number): string {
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
  const user = getUserById(userId);
  if (!user) return null;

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
      : user.allowedCategoryIds;

  const nowIso = new Date().toISOString();

  db.prepare(
    `UPDATE users
     SET status = 'Active', expires_at = ?, active_plan = ?, allowed_category_ids = ?, updated_at = ?
     WHERE id = ?`
  ).run(newExpiry, planLabel, JSON.stringify(allowedCats), nowIso, userId);

  db.prepare(
    `UPDATE websites
     SET status = 'Active', expires_at = ?
     WHERE owner_id = ? OR owner_telegram_id = ?`
  ).run(newExpiry, userId, user.telegramId);

  return getUserById(userId);
}

export function listAllWebsites(): DbWebsite[] {
  const rows = db
    .prepare('SELECT * FROM websites ORDER BY created_at DESC, id DESC')
    .all() as Record<string, unknown>[];
  return rows.map(mapWebsiteRow);
}

export function listWebsitesForTelegramId(telegramId: string): DbWebsite[] {
  const rows = db
    .prepare(
      `SELECT * FROM websites
       WHERE owner_telegram_id = ? OR owner_id = ?
       ORDER BY created_at DESC, id DESC`
    )
    .all(telegramId, `usr-${telegramId}`) as Record<string, unknown>[];
  return rows.map(mapWebsiteRow);
}

export function getWebsiteById(websiteId: string): DbWebsite | null {
  const row = db
    .prepare('SELECT * FROM websites WHERE id = ?')
    .get(websiteId) as Record<string, unknown> | undefined;
  return row ? mapWebsiteRow(row) : null;
}

export function getWebsiteBySlug(slug: string): DbWebsite | null {
  const row = db
    .prepare('SELECT * FROM websites WHERE slug = ?')
    .get(slug) as Record<string, unknown> | undefined;
  return row ? mapWebsiteRow(row) : null;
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

  // Ensure slug uniqueness by appending a short suffix if taken
  let finalSlug = input.slug;
  let finalDomain = input.domain;
  if (getWebsiteBySlug(finalSlug)) {
    const suffix = Math.floor(100 + Math.random() * 900);
    finalSlug = `${input.slug}-${suffix}`;
    finalDomain = input.domain.replace(new RegExp(`${input.slug}$`), finalSlug);
  }

  db.prepare(
    `INSERT INTO websites (
      id, unique_code, slug, name, category_id, category_name, domain,
      status, applied_theme_id, created_at, expires_at,
      owner_id, owner_telegram_id, owner_name, owner_username, total_visits
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'Active', ?, ?, ?, ?, ?, ?, ?, 0)`
  ).run(
    id,
    input.uniqueCode,
    finalSlug,
    input.name,
    input.categoryId,
    input.categoryName,
    finalDomain,
    input.appliedThemeId,
    createdAt,
    input.expiresAt,
    input.ownerId || null,
    input.ownerTelegramId || null,
    input.ownerName || null,
    input.ownerUsername || null
  );

  const created = getWebsiteById(id);
  if (!created) {
    throw new Error('Failed to create website');
  }
  return created;
}

export function updateWebsiteTheme(
  websiteId: string,
  themeId: string
): DbWebsite | null {
  const existing = getWebsiteById(websiteId);
  if (!existing) return null;

  db.prepare('UPDATE websites SET applied_theme_id = ? WHERE id = ?').run(
    themeId,
    websiteId
  );
  return getWebsiteById(websiteId);
}

export function recordWebsiteVisit(websiteId: string): void {
  const dateKey = todayIsoDate();
  db.prepare(
    'UPDATE websites SET total_visits = total_visits + 1 WHERE id = ?'
  ).run(websiteId);

  db.prepare(
    `INSERT INTO website_visits (website_id, visit_date, visits)
     VALUES (?, ?, 1)
     ON CONFLICT(website_id, visit_date) DO UPDATE SET visits = visits + 1`
  ).run(websiteId, dateKey);
}

export function getUserStats(
  telegramId: string,
  baseHost: string
): ComputedUserStats {
  const userSites = listWebsitesForTelegramId(telegramId);
  const primarySite = userSites[0] || null;
  const totalVisits = userSites.reduce((sum, s) => sum + s.totalVisits, 0);

  // Build exact 7-day trend ending today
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

  const visitsByDate = new Map<string, number>();
  if (userSites.length > 0) {
    const placeholders = userSites.map(() => '?').join(',');
    const rows = db
      .prepare(
        `SELECT visit_date, SUM(visits) AS total
         FROM website_visits
         WHERE website_id IN (${placeholders}) AND visit_date >= ?
         GROUP BY visit_date`
      )
      .all(...userSites.map((s) => s.id), dateKeys[0].iso) as {
      visit_date: string;
      total: number;
    }[];

    for (const r of rows) {
      visitsByDate.set(r.visit_date, Number(r.total || 0));
    }
  }

  const trend7Days: DailyVisitPoint[] = dateKeys.map((dk) => ({
    day: dk.day,
    date: dk.date,
    visits: visitsByDate.get(dk.iso) || 0,
  }));

  const visitsToday = trend7Days[trend7Days.length - 1]?.visits || 0;

  // Compute real rank among all registered users by total website visits
  const rankedRows = db
    .prepare(
      `SELECT u.telegram_id, COALESCE(SUM(w.total_visits), 0) AS total_v
       FROM users u
       LEFT JOIN websites w ON w.owner_telegram_id = u.telegram_id
       GROUP BY u.telegram_id
       ORDER BY total_v DESC, u.created_at ASC`
    )
    .all() as { telegram_id: string; total_v: number }[];

  const totalRankedUsers = Math.max(rankedRows.length, 1);
  const rankIndex = rankedRows.findIndex((r) => r.telegram_id === telegramId);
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
  const rows = db
    .prepare('SELECT category_id, monthly_price FROM category_pricing')
    .all() as { category_id: string; monthly_price: number }[];

  const result: Record<string, number> = { ...DEFAULT_PRICING };
  for (const row of rows) {
    result[row.category_id] = Number(row.monthly_price);
  }
  return result;
}

export function updateCategoryPricing(
  updates: Record<string, number>
): Record<string, number> {
  const stmt = db.prepare(
    `INSERT INTO category_pricing (category_id, monthly_price)
     VALUES (?, ?)
     ON CONFLICT(category_id) DO UPDATE SET monthly_price = excluded.monthly_price`
  );

  for (const [catId, price] of Object.entries(updates)) {
    if (catId in DEFAULT_PRICING) {
      stmt.run(catId, Math.round(price));
    }
  }
  return getCategoryPricing();
}

export function saveBroadcast(record: Omit<DbBroadcast, 'id'>): DbBroadcast {
  const id = `bc-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
  const nowIso = new Date().toISOString();
  db.prepare(
    `INSERT INTO broadcasts (id, message, audience, recipient_count, sent_at, delivery_mode, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    record.message,
    record.audience,
    record.recipientCount,
    record.sentAt,
    record.deliveryMode,
    nowIso
  );

  return { id, ...record };
}

export function listBroadcasts(limit = 20): DbBroadcast[] {
  const rows = db
    .prepare('SELECT * FROM broadcasts ORDER BY created_at DESC LIMIT ?')
    .all(limit) as Record<string, unknown>[];

  return rows.map((row) => ({
    id: String(row.id),
    message: String(row.message),
    audience: row.audience === 'active' ? 'active' : 'all',
    recipientCount: Number(row.recipient_count || 0),
    sentAt: String(row.sent_at),
    deliveryMode: row.delivery_mode === 'telegram' ? 'telegram' : 'queued',
  }));
}

export function getNotifiedCategoryIds(telegramId: string): string[] {
  const rows = db
    .prepare('SELECT category_id FROM category_notifications WHERE telegram_id = ?')
    .all(telegramId) as { category_id: string }[];
  return rows.map((r) => r.category_id);
}

export function toggleCategoryNotification(
  telegramId: string,
  categoryId: string
): boolean {
  const existing = db
    .prepare(
      'SELECT 1 FROM category_notifications WHERE telegram_id = ? AND category_id = ?'
    )
    .get(telegramId, categoryId);

  if (existing) {
    db.prepare(
      'DELETE FROM category_notifications WHERE telegram_id = ? AND category_id = ?'
    ).run(telegramId, categoryId);
    return false;
  }

  db.prepare(
    'INSERT INTO category_notifications (telegram_id, category_id, created_at) VALUES (?, ?, ?)'
  ).run(telegramId, categoryId, new Date().toISOString());
  return true;
}
