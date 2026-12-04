export type TabType = 'home' | 'my-webs' | 'stats' | 'profile';

export type DateRangeType = '24h' | '7d' | '30d';

export interface WebCategory {
  id: string;
  name: string;
  slug: string;
  themeCount: number;
  status: 'Available' | 'Coming Soon';
  description: string;
  bannerUrl: string;
  monthlyPrice: number;
}

export interface WebTheme {
  id: string;
  categoryId: string;
  name: string;
  tagline: string;
  previewImageUrl?: string;
  svgPattern?: 'monolith' | 'apex';
  layoutStyle: string;
  version: string;
  features: string[];
}

export interface PurchasedWebsite {
  id: string;
  uniqueCode: string;
  name: string;
  categoryId: string;
  categoryName: string;
  domain: string;
  status: 'Active' | 'Suspended' | 'Expired';
  appliedThemeId: string;
  createdAt: string;
  expiresAt: string;
  ownerId?: string;
  ownerName?: string;
  ownerUsername?: string;
}

export interface ManagedUser {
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

export interface CategoryPricing {
  categoryId: string;
  categoryName: string;
  monthlyPrice: number;
}

export interface BroadcastRecord {
  id: string;
  message: string;
  audience: 'all' | 'active';
  recipientCount: number;
  sentAt: string;
  deliveryMode: 'telegram' | 'queued';
}

export interface SystemStatusInfo {
  serverOnline: boolean;
  uptimeSeconds: number;
  databaseStatus: 'Connected' | 'Error';
  telegramBotConfigured: boolean;
  checkedAt: string;
}

export interface DailyVisitPoint {
  day: string;
  date: string;
  visits: number;
}

export interface UserWebStats {
  webLink: string;
  uniqueCode: string;
  totalVisits: number;
  visitsToday: number;
  rank: number;
  totalRankedUsers: number;
  trend7Days: DailyVisitPoint[];
}

export interface TelegramUserProfile {
  username: string;
  displayName: string;
  telegramId: string;
  photoUrl?: string;
  connected: boolean;
  subscriptionTier: 'Free' | 'Pro';
  subscriptionExpiry: string;
  joinedDate: string;
  region: string;
  twoFactorEnabled: boolean;
  activeSessions: number;
  role: 'user' | 'admin';
}
