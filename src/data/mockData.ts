import {
  WebCategory,
  WebTheme,
  PurchasedWebsite,
  UserWebStats,
  TelegramUserProfile,
} from '../types';

export const WEB_CATEGORIES: WebCategory[] = [
  {
    id: 'cat-free-fire',
    name: 'Free Fire Webs',
    slug: 'free-fire',
    themeCount: 5,
    status: 'Available',
    description:
      'High-conversion tactical tournament, guild roster, and diamond pass showcase templates engineered for Free Fire communities.',
    bannerUrl: '/src/assets/images/category_free_fire_1796130697993.jpg',
  },
  {
    id: 'cat-bgmi',
    name: 'BGMI Webs',
    slug: 'bgmi',
    themeCount: 0,
    status: 'Coming Soon',
    description:
      'Esports scrimmage portals, clan recruitment hubs, and live leaderboard engines tailored for BGMI competitive squads.',
    bannerUrl: '/src/assets/images/category_bgmi_1796130698659.jpg',
  },
  {
    id: 'cat-collections',
    name: 'More Web Collections',
    slug: 'more-collections',
    themeCount: 0,
    status: 'Coming Soon',
    description:
      'Multi-title creator storefronts, cross-platform tournament brackets, and automated team management suites.',
    bannerUrl: '/src/assets/images/category_collections_1796130694311.jpg',
  },
];

export const FREE_FIRE_THEMES: WebTheme[] = [
  {
    id: 'theme-ff-obsidian',
    categoryId: 'cat-free-fire',
    name: 'Obsidian Phantom',
    tagline: 'Stealth dark-ops guild showcase with razor-sharp contrast and instant roster cards.',
    previewImageUrl: '/src/assets/images/theme_ff_obsidian_1796130698624.jpg',
    layoutStyle: 'Editorial Split + Roster Matrix',
    version: '2.4',
    features: ['Instant Guild Join Drawer', 'Live K/D Stat Grid', 'Tournament Schedule Feed'],
  },
  {
    id: 'theme-ff-eclipse',
    categoryId: 'cat-free-fire',
    name: 'Eclipse Vanguard',
    tagline: 'Championship stage layout built for major custom-room hosts and prize-pool events.',
    previewImageUrl: '/src/assets/images/theme_ff_eclipse_1796130703065.jpg',
    layoutStyle: 'Arena Centerpiece + Bracket Table',
    version: '2.1',
    features: ['Automated Room ID Reveal', 'Point Table Calculator', 'Squad Check-in Form'],
  },
  {
    id: 'theme-ff-shadow',
    categoryId: 'cat-free-fire',
    name: 'Shadow Protocol',
    tagline: 'HUD-inspired tactical interface with monochrome telemetry and high-speed CTA blocks.',
    previewImageUrl: '/src/assets/images/theme_ff_shadow_1796130704735.jpg',
    layoutStyle: 'Tactical Telemetry Grid',
    version: '1.9',
    features: ['Headshot Accuracy Showcase', 'Weapon Loadout Cards', 'Direct Telegram Bot Sync'],
  },
  {
    id: 'theme-ff-monolith',
    categoryId: 'cat-free-fire',
    name: 'Noir Monolith',
    tagline: 'Ultra-minimal architectural typography paired with high-impact monochrome match cards.',
    svgPattern: 'monolith',
    layoutStyle: 'Swiss Grid Brutalist',
    version: '2.0',
    features: ['Zero-Latency Page Load', 'Minimalist Match Archive', 'One-Tap Discord & TG Link'],
  },
  {
    id: 'theme-ff-apex',
    categoryId: 'cat-free-fire',
    name: 'Apex Carbon',
    tagline: 'Precision geometric wireframe architecture optimized for mobile esports rosters.',
    svgPattern: 'apex',
    layoutStyle: 'Modular Bento Showcase',
    version: '2.3',
    features: ['Sponsor Banner Slot', 'MVP Highlight Carousel', 'Custom Domain SSL Ready'],
  },
];

export const INITIAL_PURCHASED_WEBSITES: PurchasedWebsite[] = [];

export const USER_WEB_STATS: UserWebStats = {
  webLink: 'https://aerox.gg/u/kaizen',
  uniqueCode: 'AX-FF-9042',
  totalVisits: 14820,
  visitsToday: 1420,
  rank: 12,
  totalRankedUsers: 2450,
  trend7Days: [
    { day: 'Wed', date: '25 Nov', visits: 1680 },
    { day: 'Thu', date: '26 Nov', visits: 1890 },
    { day: 'Fri', date: '27 Nov', visits: 2140 },
    { day: 'Sat', date: '28 Nov', visits: 2590 },
    { day: 'Sun', date: '29 Nov', visits: 2810 },
    { day: 'Mon', date: '30 Nov', visits: 2290 },
    { day: 'Tue', date: '01 Dec', visits: 1420 },
  ],
};

export const INITIAL_USER_PROFILE: TelegramUserProfile = {
  username: '@kaizen_aerox',
  displayName: 'Kaizen Vance',
  telegramId: '6492018473',
  photoUrl: '/assets/aistudio/IMG_7216_4e49661c.jpeg',
  connected: true,
  subscriptionTier: 'Pro',
  subscriptionExpiry: '14 Jan 2027',
  joinedDate: 'August 2026',
  region: 'Asia-East (Singapore Node)',
  twoFactorEnabled: true,
  activeSessions: 2,
  role: 'user',
};
