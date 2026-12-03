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
  status: 'Active' | 'Expired';
  appliedThemeId: string;
  createdAt: string;
  expiresAt: string;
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
