/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useCallback, useEffect } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import {
  TabType,
  WebCategory,
  WebTheme,
  PurchasedWebsite,
  TelegramUserProfile,
  ManagedUser,
  BroadcastRecord,
} from './types';
import {
  WEB_CATEGORIES,
  ALL_THEMES,
  INITIAL_PURCHASED_WEBSITES,
  USER_WEB_STATS,
  INITIAL_USER_PROFILE,
  INITIAL_MANAGED_USERS,
  INITIAL_ADMIN_WEBSITES,
} from './data/mockData';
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

const CATEGORY_CODE_PREFIX: Record<string, string> = {
  'cat-free-fire': 'FF',
  'cat-bgmi': 'BG',
  'cat-flipkart': 'FK',
  'cat-meesho': 'MS',
};

function computeExtendedExpiry(currentExpiry: string, daysToAdd: number): string {
  const now = new Date();
  const parsed = Date.parse(currentExpiry);
  const baseDate =
    !Number.isNaN(parsed) && parsed > now.getTime() ? new Date(parsed) : now;
  const nextDate = new Date(baseDate.getTime() + daysToAdd * 24 * 60 * 60 * 1000);
  return nextDate.toISOString().slice(0, 10);
}

function formatTodayDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function App() {
  // Primary bottom navigation tab
  const [activeTab, setActiveTab] = useState<TabType>('home');

  // Sub-view for Theme Selection page (when opening a category or managing a website)
  const [activeCategoryForThemes, setActiveCategoryForThemes] =
    useState<WebCategory | null>(null);

  // Category catalog with live-editable monthly pricing
  const [categories, setCategories] = useState<WebCategory[]>(WEB_CATEGORIES);

  // Regular user's websites state
  const [websites, setWebsites] = useState<PurchasedWebsite[]>(
    INITIAL_PURCHASED_WEBSITES
  );

  // Admin: All deployed websites across users
  const [adminWebsites, setAdminWebsites] = useState<PurchasedWebsite[]>(
    INITIAL_ADMIN_WEBSITES
  );

  // Admin: All registered Telegram users
  const [managedUsers, setManagedUsers] = useState<ManagedUser[]>(
    INITIAL_MANAGED_USERS
  );

  // Admin: Telegram broadcast history log
  const [broadcastHistory, setBroadcastHistory] = useState<BroadcastRecord[]>([]);

  // Admin preview toggle so owner can inspect normal User View anytime
  const [previewAsUser, setPreviewAsUser] = useState<boolean>(false);

  // Currently targeted website for Theme Selection
  const [selectedWebsiteId, setSelectedWebsiteId] = useState<string>(
    INITIAL_ADMIN_WEBSITES[0]?.id || INITIAL_PURCHASED_WEBSITES[0]?.id || ''
  );

  // Active theme selection state
  const [activeThemeId, setActiveThemeId] = useState<string>(
    ALL_THEMES[0]?.id || 'theme-ff-obsidian'
  );

  // Categories user asked to be notified about
  const [notifiedCategoryIds, setNotifiedCategoryIds] = useState<string[]>([]);

  // User profile state (prefers live Telegram Mini App user photo/details when available)
  const [userProfile] = useState<TelegramUserProfile>(() => {
    const tgUser = (
      window as Window & {
        Telegram?: {
          WebApp?: {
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
    ).Telegram?.WebApp?.initDataUnsafe?.user;

    if (!tgUser) return INITIAL_USER_PROFILE;

    const fullName = [tgUser.first_name, tgUser.last_name]
      .filter(Boolean)
      .join(' ')
      .trim();

    return {
      ...INITIAL_USER_PROFILE,
      displayName: fullName || INITIAL_USER_PROFILE.displayName,
      username: tgUser.username
        ? `@${tgUser.username}`
        : INITIAL_USER_PROFILE.username,
      telegramId: tgUser.id ? String(tgUser.id) : INITIAL_USER_PROFILE.telegramId,
      photoUrl: tgUser.photo_url || INITIAL_USER_PROFILE.photoUrl,
    };
  });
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

  // Sync live global pricing from Express backend on mount
  useEffect(() => {
    let mounted = true;
    fetch('/api/admin/pricing')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { ok?: boolean; pricing?: Record<string, number> } | null) => {
        if (!mounted || !data?.ok || !data.pricing) return;
        const pricingMap = data.pricing;
        setCategories((prev) =>
          prev.map((cat) =>
            typeof pricingMap[cat.id] === 'number'
              ? { ...cat, monthlyPrice: pricingMap[cat.id] }
              : cat
          )
        );
      })
      .catch(() => {
        // Keep default catalog prices if backend is unreachable
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Switch primary tab and exit theme selection sub-view
  const handleSelectTab = (tab: TabType) => {
    setActiveCategoryForThemes(null);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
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

  // Apply Theme handler
  const handleApplyTheme = (websiteId: string | null, theme: WebTheme) => {
    setActiveThemeId(theme.id);
    if (websiteId) {
      if (isAdminMode) {
        const targetSite = adminWebsites.find((w) => w.id === websiteId);
        setAdminWebsites((prev) =>
          prev.map((site) =>
            site.id === websiteId ? { ...site, appliedThemeId: theme.id } : site
          )
        );
        if (targetSite) {
          triggerToast(
            `Applied "${theme.name}"`,
            `${targetSite.name} (${targetSite.uniqueCode}) updated`
          );
          return;
        }
      } else {
        const targetSite = websites.find((w) => w.id === websiteId);
        setWebsites((prev) =>
          prev.map((site) =>
            site.id === websiteId ? { ...site, appliedThemeId: theme.id } : site
          )
        );
        if (targetSite) {
          triggerToast(
            `Applied "${theme.name}"`,
            `${targetSite.name} (${targetSite.uniqueCode}) updated`
          );
          return;
        }
      }
    }
    triggerToast(`Applied "${theme.name}"`, 'Theme updated');
  };

  // Admin: Block / Unblock user (instantly suspends or restores all user websites)
  const handleToggleBlockUser = (userId: string) => {
    const targetUser = managedUsers.find((u) => u.id === userId);
    if (!targetUser) return;

    const nextStatus: ManagedUser['status'] =
      targetUser.status === 'Blocked' ? 'Active' : 'Blocked';

    setManagedUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, status: nextStatus } : u))
    );

    const affectedSitesCount = adminWebsites.filter(
      (site) => site.ownerId === userId
    ).length;

    setAdminWebsites((prev) =>
      prev.map((site) => {
        if (site.ownerId !== userId) return site;
        return {
          ...site,
          status: nextStatus === 'Blocked' ? 'Suspended' : 'Active',
        };
      })
    );

    triggerToast(
      nextStatus === 'Blocked'
        ? `Blocked ${targetUser.username}`
        : `Unblocked ${targetUser.username}`,
      nextStatus === 'Blocked'
        ? `${affectedSitesCount} live website${affectedSitesCount === 1 ? '' : 's'} instantly paused`
        : `${affectedSitesCount} website${affectedSitesCount === 1 ? '' : 's'} restored to active`
    );
  };

  // Admin: Extend / Renew user subscription after manual UPI screenshot check
  const handleExtendSubscription = (
    userId: string,
    days: number,
    categoryId?: string
  ) => {
    const targetUser = managedUsers.find((u) => u.id === userId);
    if (!targetUser) return;

    const newExpiry = computeExtendedExpiry(targetUser.expiresAt, days);
    const chosenCat = categories.find((c) => c.id === categoryId);
    const durationLabel = days === 365 ? '1 Year' : `${days} Days`;
    const planLabel = chosenCat
      ? `${chosenCat.name.replace(' Webs', '')} · ${durationLabel}`
      : `${targetUser.activePlan.split('·')[0].trim()} · ${durationLabel}`;

    setManagedUsers((prev) =>
      prev.map((u) => {
        if (u.id !== userId) return u;
        const updatedCats =
          categoryId && !u.allowedCategoryIds.includes(categoryId)
            ? [...u.allowedCategoryIds, categoryId]
            : u.allowedCategoryIds;
        return {
          ...u,
          status: 'Active',
          expiresAt: newExpiry,
          activePlan: planLabel,
          allowedCategoryIds: updatedCats,
        };
      })
    );

    setAdminWebsites((prev) =>
      prev.map((site) => {
        if (site.ownerId !== userId) return site;
        return {
          ...site,
          status: 'Active',
          expiresAt: newExpiry,
        };
      })
    );

    triggerToast(
      `Extended ${targetUser.username} (+${durationLabel})`,
      `Valid until ${newExpiry} · Active plan updated`
    );
  };

  // Admin: Update Global Category Pricing (synced to Express backend)
  const handleSavePricing = async (pricingMap: Record<string, number>) => {
    try {
      const response = await fetch('/api/admin/pricing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pricing: pricingMap }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        pricing?: Record<string, number>;
        error?: string;
      };

      const appliedMap = data.pricing || pricingMap;

      setCategories((prev) =>
        prev.map((cat) =>
          typeof appliedMap[cat.id] === 'number'
            ? { ...cat, monthlyPrice: appliedMap[cat.id] }
            : cat
        )
      );

      if (response.ok && data.ok) {
        triggerToast(
          'Global Pricing Updated',
          'New category rates are now active across AeroX Webs'
        );
      } else {
        triggerToast(
          'Pricing Updated Locally',
          data.error || 'Could not sync with server'
        );
      }
    } catch {
      setCategories((prev) =>
        prev.map((cat) =>
          typeof pricingMap[cat.id] === 'number'
            ? { ...cat, monthlyPrice: pricingMap[cat.id] }
            : cat
        )
      );
      triggerToast('Pricing Saved', 'Updated rates applied in panel');
    }
  };

  // Admin: Send Telegram Bot Broadcast to all or active users
  const handleSendBroadcast = async (
    message: string,
    audience: 'all' | 'active'
  ): Promise<boolean> => {
    const recipients =
      audience === 'active'
        ? managedUsers.filter((u) => u.status === 'Active')
        : managedUsers;

    const chatIds = recipients.map((u) => u.telegramId);

    try {
      const response = await fetch('/api/admin/broadcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message,
          audience,
          recipientIds: chatIds,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        deliveryMode?: 'telegram' | 'queued';
        deliveredCount?: number;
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

      const mode: 'telegram' | 'queued' =
        data.deliveryMode === 'telegram' ? 'telegram' : 'queued';

      const record: BroadcastRecord = {
        id: `bc-${Date.now()}`,
        message,
        sentAt: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
        recipientCount: data.deliveredCount ?? recipients.length,
        audience,
        deliveryMode: mode,
      };

      setBroadcastHistory((prev) => [record, ...prev]);

      triggerToast(
        mode === 'telegram'
          ? `Broadcast Sent (${data.deliveredCount ?? recipients.length} users)`
          : `Broadcast Queued (${recipients.length} users)`,
        data.notice || 'Announcement logged for Telegram bot delivery'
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

  // Toggle "Notify Me" on Coming Soon categories
  const handleToggleNotify = (categoryId: string, categoryName: string) => {
    setNotifiedCategoryIds((prev) => {
      const exists = prev.includes(categoryId);
      if (exists) {
        triggerToast(`Removed notification for ${categoryName}`);
        return prev.filter((id) => id !== categoryId);
      } else {
        triggerToast(
          `Subscribed to ${categoryName}`,
          'We will message your Telegram account on launch'
        );
        return [...prev, categoryId];
      }
    });
  };

  // Create / Deploy a new website
  const handleCreateWebsite = (
    name: string,
    domainPrefix: string,
    themeId: string,
    categoryId: string,
    ownerId?: string
  ) => {
    const category =
      categories.find((c) => c.id === categoryId) || categories[0];
    const prefixCode = CATEGORY_CODE_PREFIX[category.id] || 'AX';
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const assignedUser = ownerId
      ? managedUsers.find((u) => u.id === ownerId)
      : undefined;

    const today = formatTodayDate();
    const defaultExpiry = computeExtendedExpiry(today, 30);

    const newSite: PurchasedWebsite = {
      id: `web-${Date.now()}`,
      uniqueCode: `AX-${prefixCode}-${randomNum}`,
      name,
      categoryId: category.id,
      categoryName: category.name,
      domain: `aerox.gg/u/${domainPrefix}`,
      status: 'Active',
      appliedThemeId: themeId,
      createdAt: today,
      expiresAt: assignedUser?.expiresAt || defaultExpiry,
      ownerId: assignedUser?.id,
      ownerName: assignedUser?.displayName || userProfile.displayName,
      ownerUsername: assignedUser?.username || userProfile.username,
    };

    if (isAdminMode) {
      setAdminWebsites((prev) => [newSite, ...prev]);
    } else {
      setWebsites((prev) => [newSite, ...prev]);
    }

    setSelectedWebsiteId(newSite.id);
    setActiveCategoryForThemes(null);
    setActiveTab('my-webs');
    triggerToast(
      `Deployed ${newSite.name}`,
      `${newSite.uniqueCode} · ${newSite.categoryName} is now live`
    );
  };

  const getThemeNameById = (themeId: string) => {
    return (
      ALL_THEMES.find((t) => t.id === themeId)?.name || 'Obsidian Phantom'
    );
  };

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
                  onToggleBlockUser={handleToggleBlockUser}
                  onExtendSubscription={handleExtendSubscription}
                />
              ) : (
                <StatsView
                  websites={websites}
                  userStats={USER_WEB_STATS}
                  onOpenWebsitePreview={(site) => setOpenLinkWebsite(site)}
                  onExploreWebs={() => handleSelectTab('home')}
                />
              ))}

            {activeTab === 'profile' &&
              (isAdminMode ? (
                <AdminProfileView
                  profile={userProfile}
                  categories={categories}
                  users={managedUsers}
                  broadcastHistory={broadcastHistory}
                  onSavePricing={handleSavePricing}
                  onSendBroadcast={handleSendBroadcast}
                  onSwitchToUserPreview={() => {
                    setPreviewAsUser(true);
                    setActiveTab('home');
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
                    triggerToast(
                      'Admin Connected',
                      `Signed in as ${userProfile.username}`
                    );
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
                          triggerToast('Returned to Admin Panel');
                        }
                      : undefined
                  }
                  onSelectSubscriptionPlan={async (plan) => {
                    try {
                      const response = await fetch('/api/subscription-request', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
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
                          'Delivered directly to your Telegram Bot'
                        );
                      } else {
                        triggerToast(
                          `${plan.duration} Plan Selected (${plan.price})`,
                          data.error ||
                            'Configure Telegram bot secrets to send directly'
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
                    triggerToast(
                      'Telegram Connected',
                      `Signed in as ${userProfile.username}`
                    );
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
            handleApplyTheme(activeWebsiteForPreview.id, theme);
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
