import type { DbWebsite } from './db.ts';

interface ThemeTemplateMeta {
  name: string;
  tagline: string;
  accent: string;
  accentText: string;
  bgGradient: string;
  badge: string;
  ctaLabel: string;
  highlights: string[];
}

const THEME_TEMPLATES: Record<string, ThemeTemplateMeta> = {
  'theme-ff-obsidian': {
    name: 'Obsidian Phantom',
    tagline: 'Stealth dark-ops guild showcase & tournament arena.',
    accent: '#ffffff',
    accentText: '#000000',
    bgGradient: 'radial-gradient(circle at top, #1f1f1f 0%, #050505 65%)',
    badge: 'FREE FIRE ESPORTS',
    ctaLabel: 'Join Squad / Register',
    highlights: ['Instant Guild Join', 'Live K/D Stat Grid', 'Tournament Schedule'],
  },
  'theme-ff-eclipse': {
    name: 'Eclipse Vanguard',
    tagline: 'Championship stage for custom-room hosts & prize-pool events.',
    accent: '#f59e0b',
    accentText: '#000000',
    bgGradient: 'radial-gradient(circle at top, #291c08 0%, #050505 65%)',
    badge: 'CUSTOM ROOM HUB',
    ctaLabel: 'Claim Room Slot',
    highlights: ['Room ID Reveal', 'Point Table Tracker', 'Squad Check-in'],
  },
  'theme-ff-shadow': {
    name: 'Shadow Protocol',
    tagline: 'HUD-inspired tactical interface with high-speed clan blocks.',
    accent: '#38bdf8',
    accentText: '#000000',
    bgGradient: 'radial-gradient(circle at top, #082032 0%, #050505 65%)',
    badge: 'TACTICAL PROTOCOL',
    ctaLabel: 'Connect on Telegram',
    highlights: ['Headshot Showcase', 'Weapon Loadouts', 'Telegram Bot Sync'],
  },
  'theme-ff-monolith': {
    name: 'Noir Monolith',
    tagline: 'Ultra-minimal architectural esports roster & match archive.',
    accent: '#e5e5e5',
    accentText: '#000000',
    bgGradient: 'radial-gradient(circle at top, #1c1c1c 0%, #000000 70%)',
    badge: 'SWISS MINIMAL',
    ctaLabel: 'View Match Schedule',
    highlights: ['Zero-Latency Load', 'Match Archive', 'One-Tap Social Links'],
  },
  'theme-ff-apex': {
    name: 'Apex Carbon',
    tagline: 'Precision modular bento showcase for mobile esports rosters.',
    accent: '#ef4444',
    accentText: '#ffffff',
    bgGradient: 'radial-gradient(circle at top, #2c0b0e 0%, #050505 65%)',
    badge: 'APEX ROSTER',
    ctaLabel: 'Apply for Roster',
    highlights: ['Sponsor Showcase', 'MVP Highlights', 'SSL Verified Portal'],
  },
  'theme-bgmi-vanguard': {
    name: 'BGMI Vanguard',
    tagline: 'Competitive BGMI scrimmage portal with live room updates.',
    accent: '#eab308',
    accentText: '#000000',
    bgGradient: 'radial-gradient(circle at top, #2b2105 0%, #060606 65%)',
    badge: 'BGMI SCRIMS',
    ctaLabel: 'Book Scrim Slot',
    highlights: ['Room ID Reveal', 'Squad Roster Grid', 'Live Standings'],
  },
  'theme-bgmi-tactical': {
    name: 'Tactical Squad',
    tagline: 'Clan recruitment & tournament hub for BGMI squads.',
    accent: '#22c55e',
    accentText: '#000000',
    bgGradient: 'radial-gradient(circle at top, #072914 0%, #050505 65%)',
    badge: 'BGMI CLAN HUB',
    ctaLabel: 'Join Clan',
    highlights: ['Clan Join Form', 'Match Schedule', 'MVP Leaderboard'],
  },
  'theme-fk-prime': {
    name: 'Flipkart Prime',
    tagline: 'High-conversion storefront & curated daily deal catalog.',
    accent: '#facc15',
    accentText: '#000000',
    bgGradient: 'radial-gradient(circle at top, #0c234d 0%, #060912 65%)',
    badge: 'PRIME DEALS STORE',
    ctaLabel: 'Explore Top Deals',
    highlights: ['Curated Categories', 'Verified Offers', 'Instant Inquiry'],
  },
  'theme-fk-deal': {
    name: 'Flash Sale Hub',
    tagline: 'Dark-mode flash sale showcase with live drop highlights.',
    accent: '#3b82f6',
    accentText: '#ffffff',
    bgGradient: 'radial-gradient(circle at top, #0d1d3a 0%, #050505 65%)',
    badge: 'FLASH SALE LIVE',
    ctaLabel: 'Grab Flash Deal',
    highlights: ['Limited Drops', 'Live Deal Badges', 'Direct Order Link'],
  },
  'theme-ms-pro': {
    name: 'Meesho Reseller Pro',
    tagline: 'Social commerce storefront & curated reseller lookbook.',
    accent: '#ec4899',
    accentText: '#ffffff',
    bgGradient: 'radial-gradient(circle at top, #380b23 0%, #060506 65%)',
    badge: 'RESELLER STORE',
    ctaLabel: 'Shop Collection',
    highlights: ['Lookbook Gallery', 'Fast Catalog Share', 'Direct Order Support'],
  },
  'theme-ms-hub': {
    name: 'Boutique Catalog',
    tagline: 'Luxury boutique showcase for designer & seasonal collections.',
    accent: '#a855f7',
    accentText: '#ffffff',
    bgGradient: 'radial-gradient(circle at top, #250d3a 0%, #060508 65%)',
    badge: 'BOUTIQUE CATALOG',
    ctaLabel: 'Browse Catalog',
    highlights: ['Curated Drops', 'Quick Inquiry', 'Verified Seller'],
  },
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildTelegramUrl(username?: string): string {
  if (!username) return '#';
  const cleaned = username.replace(/^@+/, '').replace(/[^a-zA-Z0-9_]/g, '');
  if (!cleaned) return '#';
  return `https://t.me/${cleaned}`;
}

export function renderUnavailablePage(reason: 'not-found' | 'suspended' | 'expired'): string {
  const title =
    reason === 'not-found'
      ? 'Website Not Found'
      : reason === 'suspended'
        ? 'Website Temporarily Suspended'
        : 'Subscription Expired';
  const message =
    reason === 'not-found'
      ? 'The AeroX Web link you opened does not exist or has been removed.'
      : reason === 'suspended'
        ? 'This website is currently paused by the administrator.'
        : 'This website subscription has expired. Contact the owner to renew.';

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)} · AeroX Webs</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      background: #000000;
      color: #ffffff;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }
    .card {
      max-width: 420px;
      width: 100%;
      background: #111111;
      border: 1px solid #292929;
      border-radius: 20px;
      padding: 32px 24px;
      text-align: center;
    }
    h1 { font-size: 20px; font-weight: 700; margin-bottom: 10px; }
    p { font-size: 14px; color: #a3a3a3; line-height: 1.5; }
    .brand { margin-top: 22px; font-size: 11px; color: #666666; letter-spacing: 0.08em; text-transform: uppercase; }
  </style>
</head>
<body>
  <div class="card">
    <h1>${escapeHtml(title)}</h1>
    <p>${escapeHtml(message)}</p>
    <div class="brand">AeroX Webs Network</div>
  </div>
</body>
</html>`;
}

export function renderPublicWebsiteHtml(website: DbWebsite): string {
  const theme =
    THEME_TEMPLATES[website.appliedThemeId] || THEME_TEMPLATES['theme-ff-obsidian'];
  const safeName = escapeHtml(website.name);
  const safeCategory = escapeHtml(website.categoryName);
  const safeCode = escapeHtml(website.uniqueCode);
  const safeThemeName = escapeHtml(theme.name);
  const safeTagline = escapeHtml(theme.tagline);
  const safeOwner = escapeHtml(website.ownerUsername || '@aerox');
  const contactHref = buildTelegramUrl(website.ownerUsername);
  const highlightsHtml = theme.highlights
    .map(
      (item) =>
        `<div class="feature-card"><div class="dot"></div><span>${escapeHtml(item)}</span></div>`
    )
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeName} · ${safeCategory}</title>
  <meta name="description" content="${safeTagline}" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      background: ${theme.bgGradient};
      color: #ffffff;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 24px 16px;
    }
    .shell {
      width: 100%;
      max-width: 560px;
      background: rgba(17, 17, 17, 0.92);
      border: 1px solid #292929;
      border-radius: 24px;
      padding: 28px 24px;
      box-shadow: 0 24px 80px rgba(0, 0, 0, 0.7);
    }
    .top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 20px;
      font-size: 11px;
      color: #a3a3a3;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }
    .badge {
      color: ${theme.accent};
      font-weight: 700;
    }
    h1 {
      font-size: 30px;
      line-height: 1.15;
      font-weight: 800;
      letter-spacing: -0.02em;
      margin-bottom: 10px;
    }
    .tagline {
      font-size: 14px;
      color: #a3a3a3;
      line-height: 1.6;
      margin-bottom: 24px;
    }
    .features {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 10px;
      margin-bottom: 24px;
    }
    .feature-card {
      background: #0a0a0a;
      border: 1px solid #262626;
      border-radius: 14px;
      padding: 12px 14px;
      font-size: 12px;
      font-weight: 600;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: ${theme.accent};
      flex-shrink: 0;
    }
    .cta {
      display: block;
      width: 100%;
      text-align: center;
      text-decoration: none;
      background: ${theme.accent};
      color: ${theme.accentText};
      font-weight: 700;
      font-size: 14px;
      padding: 14px 18px;
      border-radius: 14px;
      transition: opacity 0.15s ease;
    }
    .cta:hover { opacity: 0.9; }
    .meta {
      margin-top: 22px;
      padding-top: 16px;
      border-top: 1px solid #262626;
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 8px;
      font-size: 11px;
      color: #888888;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    }
  </style>
</head>
<body>
  <main class="shell">
    <div class="top">
      <span class="badge">${escapeHtml(theme.badge)}</span>
      <span>${safeCode}</span>
    </div>
    <h1>${safeName}</h1>
    <p class="tagline">${safeTagline}</p>
    <div class="features">${highlightsHtml}</div>
    <a class="cta" href="${escapeHtml(contactHref)}" ${contactHref !== '#' ? 'target="_blank" rel="noopener noreferrer"' : ''}>
      ${escapeHtml(theme.ctaLabel)}
    </a>
    <div class="meta">
      <span>Theme: ${safeThemeName}</span>
      <span>Owner: ${safeOwner}</span>
      <span>Visits: ${website.totalVisits.toLocaleString('en-US')}</span>
    </div>
  </main>
</body>
</html>`;
}
