import {
  WebCategory,
  WebTheme,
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
    bannerUrl: '/assets/aistudio/IMG_7231_86b49d7b.jpeg',
    monthlyPrice: 499,
  },
  {
    id: 'cat-bgmi',
    name: 'BGMI Webs',
    slug: 'bgmi',
    themeCount: 2,
    status: 'Available',
    description:
      'Esports scrimmage portals, clan recruitment hubs, and live leaderboard engines tailored for BGMI competitive squads.',
    bannerUrl: '/assets/aistudio/IMG_7233_f839fb9c.png',
    monthlyPrice: 599,
  },
  {
    id: 'cat-flipkart',
    name: 'Flipkart Webs',
    slug: 'flipkart',
    themeCount: 2,
    status: 'Available',
    description:
      'High-conversion e-commerce storefronts, flash sale hubs, and digital product catalogs engineered for modern retail.',
    bannerUrl: '/assets/aistudio/IMG_7229_15362188.jpeg',
    monthlyPrice: 799,
  },
  {
    id: 'cat-meesho',
    name: 'Meesho Webs',
    slug: 'meesho',
    themeCount: 2,
    status: 'Available',
    description:
      'Social commerce storefronts and reseller catalog portals engineered for digital entrepreneurs and social sellers.',
    bannerUrl: '/assets/aistudio/IMG_7230_434f9b63.jpeg',
    monthlyPrice: 699,
  },
];

export const FREE_FIRE_THEMES: WebTheme[] = [
  {
    id: 'theme-ff-obsidian',
    categoryId: 'cat-free-fire',
    name: 'Obsidian Phantom',
    tagline:
      'Stealth dark-ops guild showcase with razor-sharp contrast and instant roster cards.',
    previewImageUrl: '/src/assets/images/theme_obsidian_colorful_1796305122000.jpg',
    layoutStyle: 'Editorial Split + Roster Matrix',
    version: '2.4',
    features: ['Instant Guild Join Drawer', 'Live K/D Stat Grid', 'Tournament Schedule Feed'],
  },
  {
    id: 'theme-ff-eclipse',
    categoryId: 'cat-free-fire',
    name: 'Eclipse Vanguard',
    tagline:
      'Championship stage layout built for major custom-room hosts and prize-pool events.',
    previewImageUrl: '/src/assets/images/theme_eclipse_colorful_1796305139179.jpg',
    layoutStyle: 'Arena Centerpiece + Bracket Table',
    version: '2.1',
    features: ['Automated Room ID Reveal', 'Point Table Calculator', 'Squad Check-in Form'],
  },
  {
    id: 'theme-ff-shadow',
    categoryId: 'cat-free-fire',
    name: 'Shadow Protocol',
    tagline:
      'HUD-inspired tactical interface with monochrome telemetry and high-speed CTA blocks.',
    previewImageUrl: '/src/assets/images/theme_shadow_colorful_1796305120746.jpg',
    layoutStyle: 'Tactical Telemetry Grid',
    version: '1.9',
    features: ['Headshot Accuracy Showcase', 'Weapon Loadout Cards', 'Direct Telegram Bot Sync'],
  },
  {
    id: 'theme-ff-monolith',
    categoryId: 'cat-free-fire',
    name: 'Noir Monolith',
    tagline:
      'Ultra-minimal architectural typography paired with high-impact monochrome match cards.',
    previewImageUrl: '/src/assets/images/theme_monolith_colorful_1796305161599.jpg',
    layoutStyle: 'Swiss Grid Brutalist',
    version: '2.0',
    features: ['Zero-Latency Page Load', 'Minimalist Match Archive', 'One-Tap Discord & TG Link'],
  },
  {
    id: 'theme-ff-apex',
    categoryId: 'cat-free-fire',
    name: 'Apex Carbon',
    tagline:
      'Precision geometric wireframe architecture optimized for mobile esports rosters.',
    previewImageUrl: '/src/assets/images/theme_apex_colorful_1796305230925.jpg',
    layoutStyle: 'Modular Bento Showcase',
    version: '2.3',
    features: ['Sponsor Banner Slot', 'MVP Highlight Carousel', 'Custom Domain SSL Ready'],
  },
];

export const BGMI_THEMES: WebTheme[] = [
  {
    id: 'theme-bgmi-vanguard',
    categoryId: 'cat-bgmi',
    name: 'BGMI Vanguard',
    tagline:
      'Esports tournament portal with live scrimmage leaderboards and room ID reveal.',
    previewImageUrl: '/assets/aistudio/IMG_7233_f839fb9c.png',
    layoutStyle: 'Scrimmage Hub + Leaderboard',
    version: '2.0',
    features: ['Room ID Reveal', 'Squad Roster Grid', 'Direct Telegram Bot Sync'],
  },
  {
    id: 'theme-bgmi-tactical',
    categoryId: 'cat-bgmi',
    name: 'Tactical Squad',
    tagline:
      'Clan recruitment and tournament scheduling hub for competitive BGMI squads.',
    previewImageUrl: '/assets/aistudio/IMG_7233_f839fb9c.png',
    layoutStyle: 'Clan Roster Matrix',
    version: '1.9',
    features: ['Clan Join Drawer', 'Match Schedule Feed', 'MVP Showcase'],
  },
];

export const FLIPKART_THEMES: WebTheme[] = [
  {
    id: 'theme-fk-prime',
    categoryId: 'cat-flipkart',
    name: 'Flipkart Prime',
    tagline:
      'Modern blue and yellow e-commerce storefront with high-conversion product grids.',
    previewImageUrl: '/assets/images/theme_flipkart_prime_1796305510746.jpg',
    layoutStyle: 'Storefront Grid + Hero Banner',
    version: '2.0',
    features: ['Instant Cart Drawer', 'Featured Categories', 'Secure Checkout Link'],
  },
  {
    id: 'theme-fk-deal',
    categoryId: 'cat-flipkart',
    name: 'Flash Sale Hub',
    tagline:
      'Dark mode flash sale marketplace layout with countdown timers and deal cards.',
    previewImageUrl: '/assets/images/theme_flipkart_deal_1796305514711.jpg',
    layoutStyle: 'Marketplace Countdown Grid',
    version: '1.8',
    features: ['Countdown Timer', 'Live Deal Badges', 'Direct Order Form'],
  },
];

export const MEESHO_THEMES: WebTheme[] = [
  {
    id: 'theme-ms-pro',
    categoryId: 'cat-meesho',
    name: 'Meesho Reseller Pro',
    tagline:
      'Pink and magenta social commerce storefront with community lookbooks and share buttons.',
    previewImageUrl: '/assets/images/theme_meesho_pro_1796305517659.jpg',
    layoutStyle: 'Social Feed + Lookbook Grid',
    version: '2.1',
    features: ['WhatsApp Order Button', 'Lookbook Gallery', 'Catalog Share Sheet'],
  },
  {
    id: 'theme-ms-hub',
    categoryId: 'cat-meesho',
    name: 'Boutique Catalog',
    tagline:
      'Luxury purple reseller catalog layout optimized for boutique collections and designer items.',
    previewImageUrl: '/assets/images/theme_meesho_hub_1796305515500.jpg',
    layoutStyle: 'Boutique Gallery Showcase',
    version: '1.9',
    features: ['Designer Filter Bar', 'Quick Wishlist', 'Direct Inquiry Drawer'],
  },
];

export const ALL_THEMES: WebTheme[] = [
  ...FREE_FIRE_THEMES,
  ...BGMI_THEMES,
  ...FLIPKART_THEMES,
  ...MEESHO_THEMES,
];

export const EMPTY_USER_STATS: UserWebStats = {
  webLink: '',
  uniqueCode: 'NOT-ACTIVE',
  totalVisits: 0,
  visitsToday: 0,
  rank: 1,
  totalRankedUsers: 1,
  trend7Days: [
    { day: 'Day 1', date: '-', visits: 0 },
    { day: 'Day 2', date: '-', visits: 0 },
    { day: 'Day 3', date: '-', visits: 0 },
    { day: 'Day 4', date: '-', visits: 0 },
    { day: 'Day 5', date: '-', visits: 0 },
    { day: 'Day 6', date: '-', visits: 0 },
    { day: 'Today', date: '-', visits: 0 },
  ],
};

export const INITIAL_USER_PROFILE: TelegramUserProfile = {
  username: '@telegram_user',
  displayName: 'Telegram User',
  telegramId: '',
  photoUrl: undefined,
  connected: false,
  subscriptionTier: 'Free',
  subscriptionExpiry: 'No active plan',
  joinedDate: '-',
  region: 'Asia-East Node',
  twoFactorEnabled: true,
  activeSessions: 1,
  role: 'user',
};
