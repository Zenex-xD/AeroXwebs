/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useCallback, useEffect } from 'react';
import { CheckCircle2, X, ShieldAlert, Send, RefreshCw } from 'lucide-react';
import {
  TabType,
  WebCategory,
  WebTheme,
  PurchasedWebsite,
  TelegramUserProfile,
  ManagedUser,
  BroadcastRecord,
  UserWebStats,
} from './types';
import {
  WEB_CATEGORIES,
  ALL_THEMES,
  EMPTY_USER_STATS,
  INITIAL_USER_PROFILE,
} from './config/catalog';
import { TopHeader } from './components/TopHeader';
import { BottomNav } from './components/BottomNav';
import { HomeView } from './components/HomeView';
import { MyWebsView } from './components/MyWebsView';
import { ThemeSelectionView } from './components/ThemeSelectionView';
import { StatsView } from './components/StatsView';
import { ProfileView } from './components/ProfileView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { AdminUsersView } from './components/AdminUsersView';
import { AdminProfileView } from './components/AdminProfileView';
import {
  ThemePreviewModal,
  WebsiteLinkDrawer,
  ActivateWebsiteModal,
} from './components/ActionModals';

interface ToastNotification {
  id: number;
  title: string;
  subtitle?: string;
}

interface TelegramWebAppWindow extends Window {
  __AEROX_INITIAL_HASH__?: string;
  __AEROX_INITIAL_SEARCH__?: string;
  Telegram?: {
    WebApp?: {
      initData?: string;
      platform?: string;
      version?: string;
      ready?: () => void;
      expand?: () => void;
      initDataUnsafe?: {
        user?: {
          id?: number;
          first_name?: string;
          last_name?: string;
          username?: string;
          photo_url?: string;
        };
      };
    };
  };
}

function readTelegramInitData(): {
  initData: string;
  inTelegramWebView: boolean;
} {
  const win = window as TelegramWebAppWindow;
  const tgWebApp = win.Telegram?.WebApp;

  const hashCandidates = [
    window.location.hash || '',
    win.__AEROX_INITIAL_HASH__ || '',
  ];
  const searchCandidates = [
    window.location.search || '',
    win.__AEROX_INITIAL_SEARCH__ || '',
  ];

  let hashData = '';
  for (const h of hashCandidates) {
    if (!h) continue;
    const params = new URLSearchParams(h.replace(/^#/, ''));
    const val = params.get('tgWebAppData');
    if (val) {
      hashData = val;
      break;
    }
  }

  let searchData = '';
  for (const s of searchCandidates) {
    if (!s) continue;
    const params = new URLSearchParams(s.replace(/^\?/, ''));
    const val = params.get('tgWebAppData');
    if (val) {
      searchData = val;
      break;
    }
  }

  const initData = (tgWebApp?.initData || hashData || searchData || '').trim();
  const inTelegramWebView = Boolean(
    initData ||
      (tgWebApp &&
        ((tgWebApp.platform && tgWebApp.platform !== 'unknown') ||
          Boolean(tgWebApp.initDataUnsafe?.user))) ||
      hashCandidates.some((h) => h.includes('tgWebApp')) ||
      /Telegram/i.test(navigator.userAgent || '')
  );

  return { initData, inTelegramWebView };
}

export default function App() {
  // Authentication & session state (token kept strictly in React memory)
  const [authToken, setAuthToken] = useState<string>('');
  const [authState, setAuthState] = useState<
    'loading' | 'ready' | 'requires-telegram' | 'blocked' | 'error'
  >('loading');
  const [authMessage, setAuthMessage] = useState<string>('');

  // Primary bottom navigation tab
  const [activeTab, setActiveTab] = useState<TabType>('home');

  // Sub-view for Theme Selection page
  const [activeCategoryForThemes, setActiveCategoryForThemes] =
    useState<WebCategory | null>(null);

  // Category catalog with live database pricing
  const [categories, setCategories] = useState<WebCategory[]>(WEB_CATEGORIES);

  // Authenticated user's own websites & real stats
  const [websites, setWebsites] = useState<PurchasedWebsite[]>([]);
  const [userStats, setUserStats] = useState<UserWebStats>(EMPTY_USER_STATS);

  // Admin: All deployed websites, registered Telegram users & broadcast log
  const [adminWebsites, setAdminWebsites] = useState<PurchasedWebsite[]>([]);
  const [managedUsers, setManagedUsers] = useState<ManagedUser[]>([]);
  const [broadcastHistory, setBroadcastHistory] = useState<BroadcastRecord[]>([]);
  const [isAdminDataLoading, setIsAdminDataLoading] = useState<boolean>(false);
  const [adminDataError, setAdminDataError] = useState<string | null>(null);

  // Admin preview toggle so owner can inspect normal User View anytime
  const [previewAsUser, setPreviewAsUser] = useState<boolean>(false);

  // Currently targeted website for Theme Selection
  const [selectedWebsiteId, setSelectedWebsiteId] = useState<string>('');

  // Active theme selection state
  const [activeThemeId, setActiveThemeId] = useState<string>(
    ALL_THEMES[0]?.id || 'theme-ff-obsidian'
  );

  // Categories user asked to be notified about
  const [notifiedCategoryIds, setNotifiedCategoryIds] = useState<string[]>([]);

  // Verified user profile from backend
  const [userProfile, setUserProfile] =
    useState<TelegramUserProfile>(INITIAL_USER_PROFILE);
  const [isLoggedOut, setIsLoggedOut] = useState(false);

  // Modals state
  const [previewTheme, setPreviewTheme] = useState<WebTheme | null>(null);
  const [openLinkWebsite, setOpenLinkWebsite] =
    useState<PurchasedWebsite | null>(null);
  const [isNewWebModalOpen, setIsNewWebModalOpen] = useState(false);

  // Toast notification state
  const [toast, setToast] = useState<ToastNotification | null>(null);

  const isOwnerAdmin = userProfile.role === 'admin';
  const isAdminMode = isOwnerAdmin && !previewAsUser;

  const triggerToast = useCallback((title: string, subtitle?: string) => {
    const id = Date.now();
    setToast({ id, title, subtitle });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3200);
  }, []);

  const applyPricingMap = useCallback((pricingMap?: Record<string, number>) => {
    if (!pricingMap) return;
    setCategories((prev) =>
      prev.map((cat) =>
        typeof pricingMap[cat.id] === 'number'
          ? { ...cat, monthlyPrice: pricingMap[cat.id] }
          : cat
      )
    );
  }, []);

  const fetchAdminOverview = useCallback(
    async (token: string) => {
      if (!token) return;
      setIsAdminDataLoading(true);
      setAdminDataError(null);
      try {
        const res = await fetch('/api/admin/overview', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          users?: ManagedUser[];
          websites?: PurchasedWebsite[];
          broadcasts?: BroadcastRecord[];
          pricing?: Record<string, number>;
          error?: string;
        };

        if (!res.ok || !data.ok) {
          setAdminDataError(data.error || 'Could not load admin overview.');
          return;
        }

        setManagedUsers(data.users || []);
        setAdminWebsites(data.websites || []);
        setBroadcastHistory(data.broadcasts || []);
        applyPricingMap(data.pricing);
      } catch {
        setAdminDataError('Network error while loading admin data.');
      } finally {
        setIsAdminDataLoading(false);
      }
    },
    [applyPricingMap]
  );

  const fetchUserOverview = useCallback(
    async (token: string) => {
      if (!token) return;
      try {
        const res = await fetch('/api/me/overview', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          profile?: TelegramUserProfile;
          websites?: PurchasedWebsite[];
          stats?: UserWebStats;
          notifiedCategoryIds?: string[];
          pricing?: Record<string, number>;
        };
        if (!res.ok || !data.ok) return;
        if (data.profile) setUserProfile(data.profile);
        if (data.websites) setWebsites(data.websites);
        if (data.stats) setUserStats(data.stats);
        if (data.notifiedCategoryIds) {
          setNotifiedCategoryIds(data.notifiedCategoryIds);
        }
        applyPricingMap(data.pricing);
      } catch {
        // Keep current state on transient failure
      }
    },
    [applyPricingMap]
  );

  const bootstrapSession = useCallback(async () => {
    setAuthState('loading');
    setAuthMessage('');

    let { initData, inTelegramWebView } = readTelegramInitData();

    // Give Telegram iOS WebView script a brief window to finish initializing
    for (let attempt = 0; attempt < 8 && !initData; attempt += 1) {
      await new Promise((r) => setTimeout(r, 150));
      const next = readTelegramInitData();
      initData = next.initData;
      inTelegramWebView = inTelegramWebView || next.inTelegramWebView;
    }

    const tgWebApp = (window as TelegramWebAppWindow).Telegram?.WebApp;
    try {
      tgWebApp?.ready?.();
      tgWebApp?.expand?.();
    } catch {
      // Ignore outside Telegram
    }

    try {
      const res = await fetch('/api/auth/telegram', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        requiresTelegram?: boolean;
        blocked?: boolean;
        token?: string;
        profile?: TelegramUserProfile;
        pricing?: Record<string, number>;
        websites?: PurchasedWebsite[];
        stats?: UserWebStats;
        notifiedCategoryIds?: string[];
        error?: string;
      };

      if (res.status === 403 && data.blocked) {
        setAuthState('blocked');
        setAuthMessage(
          data.error || 'Your account has been suspended by the administrator.'
        );
        return;
      }

      if (!res.ok || !data.ok || !data.token || !data.profile) {
        setAuthState(data.requiresTelegram ? 'requires-telegram' : 'error');
        if (data.requiresTelegram && inTelegramWebView && !initData) {
          setAuthMessage(
            'Telegram opened this link without signed user data. Send /start in your bot and tap the inline "Open AeroX Webs" button or the bottom-left Menu button (do not use a plain URL or reply-keyboard button).'
          );
        } else {
          setAuthMessage(
            data.error || 'Open this Mini App inside Telegram to continue.'
          );
        }
        return;
      }

      setAuthToken(data.token);
      setUserProfile(data.profile);
      setWebsites(data.websites || []);
      setUserStats(data.stats || EMPTY_USER_STATS);
      setNotifiedCategoryIds(data.notifiedCategoryIds || []);
      applyPricingMap(data.pricing);

      if (data.websites && data.websites[0]) {
        setSelectedWebsiteId(data.websites[0].id);
        setActiveThemeId(data.websites[0].appliedThemeId);
      }

      setAuthState('ready');

      if (data.profile.role === 'admin') {
        await fetchAdminOverview(data.token);
      }
    } catch {
      setAuthState('error');
      setAuthMessage('Could not connect to AeroX server. Please retry.');
    }
  }, [applyPricingMap, fetchAdminOverview]);

  useEffect(() => {
    void bootstrapSession();
  }, [bootstrapSession]);

  // Switch primary tab and refresh live stats/admin data
  const handleSelectTab = (tab: TabType) => {
    setActiveCategoryForThemes(null);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (!authToken) return;
    if (isAdminMode && (tab === 'home' || tab === 'my-webs' || tab === 'stats')) {
      void fetchAdminOverview(authToken);
    } else if (!isAdminMode && (tab === 'my-webs' || tab === 'stats')) {
      void fetchUserOverview(authToken);
    }
  };

  // Open a category from Home / Admin Dashboard
  const handleExploreCategory = (category: WebCategory) => {
    setActiveCategoryForThemes(category);
    const pool = isAdminMode ? adminWebsites : websites;
    const firstMatchingWeb = pool.find((w) => w.categoryId === category.id);
    if (firstMatchingWeb) {
      setSelectedWebsiteId(firstMatchingWeb.id);
      setActiveThemeId(firstMatchingWeb.appliedThemeId);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Manage a specific website from My Webs / All Webs
  const handleManageWebsite = (website: PurchasedWebsite) => {
    const category =
      categories.find((c) => c.id === website.categoryId) || categories[0];
    setSelectedWebsiteId(website.id);
    setActiveThemeId(website.appliedThemeId);
    setActiveCategoryForThemes(category);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Apply Theme handler (persists to SQLite via backend API)
  const handleApplyTheme = async (websiteId: string | null, theme: WebTheme) => {
    setActiveThemeId(theme.id);
    if (!websiteId || !authToken) {
      triggerToast(`Selected "${theme.name}"`, 'Deploy or activate a website to apply');
      return;
    }

    try {
      const res = await fetch(`/api/websites/${encodeURIComponent(websiteId)}/theme`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ themeId: theme.id }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        website?: PurchasedWebsite;
        error?: string;
      };

      if (!res.ok || !data.ok || !data.website) {
        triggerToast('Theme Update Failed', data.error || 'Could not update theme');
        return;
      }

      const updatedSite = data.website;
      setAdminWebsites((prev) =>
        prev.map((site) => (site.id === websiteId ? updatedSite : site))
      );
      setWebsites((prev) =>
        prev.map((site) => (site.id === websiteId ? updatedSite : site))
      );

      triggerToast(
        `Applied "${theme.name}"`,
        `${updatedSite.name} (${updatedSite.uniqueCode}) is now live`
      );
    } catch {
      triggerToast('Theme Update Failed', 'Server connection error');
    }
  };

  // Admin: Block / Unblock user (persists to SQLite)
  const handleToggleBlockUser = async (userId: string) => {
    if (!authToken) return;
    const res = await fetch(
      `/api/admin/users/${encodeURIComponent(userId)}/toggle-block`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      }
    );

    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      user?: ManagedUser;
      affectedSitesCount?: number;
      websites?: PurchasedWebsite[];
      error?: string;
    };

    if (!res.ok || !data.ok || !data.user) {
      throw new Error(data.error || 'Failed to update user status.');
    }

    const updatedUser = data.user;
    setManagedUsers((prev) =>
      prev.map((u) => (u.id === userId ? updatedUser : u))
    );
    if (data.websites) {
      setAdminWebsites(data.websites);
    }

    const count = data.affectedSitesCount ?? 0;
    triggerToast(
      updatedUser.status === 'Blocked'
        ? `Blocked ${updatedUser.username}`
        : `Unblocked ${updatedUser.username}`,
      updatedUser.status === 'Blocked'
        ? `${count} live website${count === 1 ? '' : 's'} instantly paused`
        : `${count} website${count === 1 ? '' : 's'} restored to active`
    );
  };

  // Admin: Extend / Renew user subscription (persists to SQLite)
  const handleExtendSubscription = async (
    userId: string,
    days: number,
    categoryId?: string
  ) => {
    if (!authToken) return;
    const res = await fetch(
      `/api/admin/users/${encodeURIComponent(userId)}/extend`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ days, categoryId }),
      }
    );

    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      user?: ManagedUser;
      websites?: PurchasedWebsite[];
      error?: string;
    };

    if (!res.ok || !data.ok || !data.user) {
      throw new Error(data.error || 'Failed to extend subscription.');
    }

    const updatedUser = data.user;
    setManagedUsers((prev) =>
      prev.map((u) => (u.id === userId ? updatedUser : u))
    );
    if (data.websites) {
      setAdminWebsites(data.websites);
    }

    const durationLabel = days === 365 ? '1 Year' : `${days} Days`;
    triggerToast(
      `Extended ${updatedUser.username} (+${durationLabel})`,
      `Valid until ${updatedUser.expiresAt}`
    );
  };

  // Admin: Update Global Category Pricing (persisted in SQLite)
  const handleSavePricing = async (pricingMap: Record<string, number>) => {
    if (!authToken) return;
    try {
      const response = await fetch('/api/admin/pricing', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ pricing: pricingMap }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        pricing?: Record<string, number>;
        error?: string;
      };

      if (response.ok && data.ok) {
        applyPricingMap(data.pricing || pricingMap);
        triggerToast(
          'Global Pricing Updated',
          'New category rates are saved and live across AeroX Webs'
        );
      } else {
        triggerToast('Pricing Update Failed', data.error || 'Could not save pricing');
      }
    } catch {
      triggerToast('Pricing Update Failed', 'Check server connection and try again');
    }
  };

  // Admin: Send Telegram Bot Broadcast to registered users in SQLite
  const handleSendBroadcast = async (
    message: string,
    audience: 'all' | 'active'
  ): Promise<boolean> => {
    if (!authToken) return false;
    try {
      const response = await fetch('/api/admin/broadcast', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ message, audience }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        deliveryMode?: 'telegram' | 'queued';
        deliveredCount?: number;
        record?: BroadcastRecord;
        notice?: string;
        error?: string;
      };

      if (!response.ok || !data.ok) {
        triggerToast(
          'Broadcast Failed',
          data.error || 'Could not dispatch broadcast'
        );
        return false;
      }

      if (data.record) {
        setBroadcastHistory((prev) => [data.record!, ...prev]);
      }

      const mode = data.deliveryMode === 'telegram' ? 'telegram' : 'queued';
      const count = data.deliveredCount ?? 0;

      triggerToast(
        mode === 'telegram'
          ? `Broadcast Sent (${count} users)`
          : `Broadcast Queued (${count} users)`,
        data.notice || 'Delivered through Telegram Bot API'
      );
      return true;
    } catch {
      triggerToast(
        'Broadcast Error',
        'Server connection failed. Please try again.'
      );
      return false;
    }
  };

  // Toggle "Notify Me" on Coming Soon categories (persisted in SQLite)
  const handleToggleNotify = async (categoryId: string, categoryName: string) => {
    if (!authToken) return;
    try {
      const res = await fetch('/api/me/notify-category', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ categoryId }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        subscribed?: boolean;
        notifiedCategoryIds?: string[];
      };
      if (res.ok && data.ok) {
        setNotifiedCategoryIds(data.notifiedCategoryIds || []);
        if (data.subscribed) {
          triggerToast(
            `Subscribed to ${categoryName}`,
            'We will message your Telegram account on launch'
          );
        } else {
          triggerToast(`Removed notification for ${categoryName}`);
        }
      }
    } catch {
      triggerToast('Could not update notification');
    }
  };

  // Admin: Deploy a new live website in SQLite
  const handleCreateWebsite = async (
    name: string,
    domainPrefix: string,
    themeId: string,
    categoryId: string,
    ownerId?: string
  ) => {
    if (!authToken) return;
    try {
      const res = await fetch('/api/admin/websites', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          name,
          domainPrefix,
          themeId,
          categoryId,
          ownerId,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        website?: PurchasedWebsite;
        error?: string;
      };

      if (!res.ok || !data.ok || !data.website) {
        triggerToast('Deploy Failed', data.error || 'Could not deploy website');
        return;
      }

      const newSite = data.website;
      setAdminWebsites((prev) => [newSite, ...prev]);
      if (newSite.ownerId === `usr-${userProfile.telegramId}`) {
        setWebsites((prev) => [newSite, ...prev]);
      }

      setSelectedWebsiteId(newSite.id);
      setActiveCategoryForThemes(null);
      setActiveTab('my-webs');
      triggerToast(
        `Deployed ${newSite.name}`,
        `${newSite.uniqueCode} · Live at ${newSite.domain}`
      );
    } catch {
      triggerToast('Deploy Failed', 'Server connection error');
    }
  };

  const getThemeNameById = (themeId: string) => {
    return (
      ALL_THEMES.find((t) => t.id === themeId)?.name || 'Obsidian Phantom'
    );
  };

  // Loading / Telegram Required / Blocked gates
  if (authState === 'loading') {
    return (
      <div className="min-h-screen bg-[#000000] text-[#FFFFFF] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 rounded-full border-2 border-[#292929] border-t-[#FFFFFF] animate-spin mx-auto" />
          <p className="text-xs font-mono text-[#A3A3A3]">
            Verifying Telegram Session...
          </p>
        </div>
      </div>
    );
  }

  if (authState !== 'ready') {
    return (
      <div className="min-h-screen bg-[#000000] text-[#FFFFFF] flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-[#111111] border border-[#292929] rounded-2xl p-7 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-[#000000] border border-[#292929] flex items-center justify-center mx-auto">
            {authState === 'blocked' ? (
              <ShieldAlert className="w-6 h-6 text-red-400" />
            ) : (
              <Send className="w-6 h-6 text-[#FFFFFF]" />
            )}
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-xl font-bold text-[#FFFFFF]">
              {authState === 'blocked'
                ? 'Account Suspended'
                : authState === 'requires-telegram'
                  ? 'Open Inside Telegram'
                  : 'Connection Error'}
            </h1>
            <p className="text-sm text-[#A3A3A3] leading-relaxed">
              {authMessage}
            </p>
          </div>
          {authState !== 'blocked' && (
            <button
              type="button"
              onClick={() => void bootstrapSession()}
              className="w-full min-h-[44px] py-2.5 px-5 rounded-xl bg-[#FFFFFF] text-[#000000] hover:bg-[#E5E5E5] font-semibold text-xs inline-flex items-center justify-center gap-2 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry Verification</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  const activeWebsitePool = isAdminMode ? adminWebsites : websites;
  const activeWebsiteForPreview =
    activeWebsitePool.find((w) => w.id === selectedWebsiteId) ||
    activeWebsitePool[0] ||
    null;

  const activeWebsBadgeCount = isAdminMode
    ? adminWebsites.filter((w) => w.status === 'Active').length
    : websites.length;

  return (
    <div className="min-h-screen bg-[#000000] text-[#FFFFFF] flex flex-col">
      {/* Sticky Top Header */}
      <TopHeader
        activeTab={activeTab}
        subViewTitle={
          activeCategoryForThemes ? activeCategoryForThemes.name : undefined
        }
        onBack={
          activeCategoryForThemes
            ? () => setActiveCategoryForThemes(null)
            : undefined
        }
        onSelectTab={handleSelectTab}
        onPrimaryAction={() => setIsNewWebModalOpen(true)}
        primaryActionLabel="Deploy Web"
        showPrimaryAction={isAdminMode}
        isAdmin={isAdminMode}
      />

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-24">
        {activeCategoryForThemes ? (
          <ThemeSelectionView
            category={activeCategoryForThemes}
            themes={ALL_THEMES}
            userWebsites={activeWebsitePool}
            selectedWebsiteId={selectedWebsiteId}
            activeThemeId={activeThemeId}
            isAdmin={isAdminMode}
            onSelectWebsiteId={setSelectedWebsiteId}
            onApplyTheme={handleApplyTheme}
            onPreviewTheme={(theme) => setPreviewTheme(theme)}
            onBack={() => setActiveCategoryForThemes(null)}
            onActivateNewWeb={() => setIsNewWebModalOpen(true)}
          />
        ) : (
          <>
            {activeTab === 'home' &&
              (isAdminMode ? (
                <AdminDashboardView websites={adminWebsites} />
              ) : (
                <HomeView
                  categories={categories}
                  notifiedCategoryIds={notifiedCategoryIds}
                  onExploreCategory={handleExploreCategory}
                  onToggleNotify={handleToggleNotify}
                  onGoToMyWebs={() => handleSelectTab('my-webs')}
                  ownedWebsiteCount={websites.length}
                />
              ))}

            {activeTab === 'my-webs' && (
              <MyWebsView
                websites={activeWebsitePool}
                themes={ALL_THEMES}
                isAdmin={isAdminMode}
                onExploreWebs={() => handleSelectTab('home')}
                onOpenNewWebModal={() => setIsNewWebModalOpen(true)}
              />
            )}

            {activeTab === 'stats' &&
              (isAdminMode ? (
                <AdminUsersView
                  users={managedUsers}
                  websites={adminWebsites}
                  categories={categories}
                  isLoading={isAdminDataLoading}
                  error={adminDataError}
                  onRetry={() => void fetchAdminOverview(authToken)}
                  onToggleBlockUser={handleToggleBlockUser}
                  onExtendSubscription={handleExtendSubscription}
                />
              ) : (
                <StatsView
                  websites={websites}
                  userStats={userStats}
                  onOpenWebsitePreview={(site) => setOpenLinkWebsite(site)}
                  onExploreWebs={() => handleSelectTab('home')}
                />
              ))}

            {activeTab === 'profile' &&
              (isAdminMode ? (
                <AdminProfileView
                  profile={userProfile}
                  authToken={authToken}
                  categories={categories}
                  users={managedUsers}
                  broadcastHistory={broadcastHistory}
                  onSavePricing={handleSavePricing}
                  onSendBroadcast={handleSendBroadcast}
                  onSwitchToUserPreview={() => {
                    setPreviewAsUser(true);
                    setActiveTab('home');
                    void fetchUserOverview(authToken);
                    triggerToast(
                      'User View Preview',
                      'Open Profile tab anytime to return to Admin Panel'
                    );
                  }}
                  onLogout={() => {
                    setIsLoggedOut(true);
                    triggerToast('Admin session disconnected');
                  }}
                  onReconnect={() => {
                    setIsLoggedOut(false);
                    void bootstrapSession();
                  }}
                  isLoggedOut={isLoggedOut}
                />
              ) : (
                <ProfileView
                  profile={userProfile}
                  onReturnToAdmin={
                    isOwnerAdmin
                      ? () => {
                          setPreviewAsUser(false);
                          setActiveTab('home');
                          void fetchAdminOverview(authToken);
                          triggerToast('Returned to Admin Panel');
                        }
                      : undefined
                  }
                  onSelectSubscriptionPlan={async (plan) => {
                    try {
                      const response = await fetch('/api/subscription-request', {
                        method: 'POST',
                        headers: {
                          'Content-Type': 'application/json',
                          Authorization: `Bearer ${authToken}`,
                        },
                        body: JSON.stringify({
                          planId: plan.id,
                          displayName: userProfile.displayName,
                          username: userProfile.username,
                          telegramId: userProfile.telegramId,
                        }),
                      });

                      const data = (await response.json().catch(() => ({}))) as {
                        ok?: boolean;
                        error?: string;
                      };

                      if (response.ok && data.ok) {
                        triggerToast(
                          `${plan.duration} Plan Request Sent`,
                          'Delivered directly to Admin on Telegram'
                        );
                      } else {
                        triggerToast(
                          `${plan.duration} Plan Selected (${plan.price})`,
                          data.error ||
                            'Configure BOT_TOKEN and ADMIN_ID in Railway Variables'
                        );
                      }
                    } catch {
                      triggerToast(
                        'Could not send request',
                        'Check server connection and try again'
                      );
                    }
                  }}
                  onLogout={() => {
                    setIsLoggedOut(true);
                    triggerToast('Telegram session disconnected');
                  }}
                  onReconnect={() => {
                    setIsLoggedOut(false);
                    void bootstrapSession();
                  }}
                  isLoggedOut={isLoggedOut}
                />
              ))}
          </>
        )}
      </main>

      {/* Fixed Bottom Navigation Bar */}
      <BottomNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        websiteCount={activeWebsBadgeCount}
        isAdmin={isAdminMode}
      />

      {/* Monochrome Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-sm bg-[#111111] border border-[#FFFFFF] rounded-2xl px-4 py-3 shadow-2xl flex items-center justify-between gap-3 transition-all"
        >
          <div className="flex items-center gap-3 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-[#FFFFFF] shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#FFFFFF] truncate">
                {toast.title}
              </p>
              {toast.subtitle && (
                <p className="text-[11px] text-[#A3A3A3] truncate">
                  {toast.subtitle}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-[#A3A3A3] hover:text-[#FFFFFF] p-1"
            aria-label="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Theme Preview Modal */}
      <ThemePreviewModal
        theme={previewTheme}
        activeWebsite={activeWebsiteForPreview}
        onClose={() => setPreviewTheme(null)}
        onApply={(theme) => {
          if (activeWebsiteForPreview) {
            void handleApplyTheme(activeWebsiteForPreview.id, theme);
          }
        }}
      />

      {/* Open Website Endpoint Drawer */}
      <WebsiteLinkDrawer
        website={openLinkWebsite}
        themeName={
          openLinkWebsite
            ? getThemeNameById(openLinkWebsite.appliedThemeId)
            : ''
        }
        onClose={() => setOpenLinkWebsite(null)}
        onManageThemes={handleManageWebsite}
      />

      {/* Admin-Only: Deploy New Website Modal */}
      <ActivateWebsiteModal
        isOpen={isAdminMode && isNewWebModalOpen}
        categories={categories}
        themes={ALL_THEMES}
        users={isAdminMode ? managedUsers : []}
        onClose={() => setIsNewWebModalOpen(false)}
        onCreateWebsite={handleCreateWebsite}
      />
    </div>
  );
}
