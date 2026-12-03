/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useCallback } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import {
  TabType,
  WebCategory,
  WebTheme,
  PurchasedWebsite,
  TelegramUserProfile,
} from './types';
import {
  WEB_CATEGORIES,
  FREE_FIRE_THEMES,
  INITIAL_PURCHASED_WEBSITES,
  USER_WEB_STATS,
  INITIAL_USER_PROFILE,
} from './data/mockData';
import { TopHeader } from './components/TopHeader';
import { BottomNav } from './components/BottomNav';
import { HomeView } from './components/HomeView';
import { MyWebsView } from './components/MyWebsView';
import { ThemeSelectionView } from './components/ThemeSelectionView';
import { StatsView } from './components/StatsView';
import { ProfileView } from './components/ProfileView';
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

export default function App() {
  // Primary bottom navigation tab
  const [activeTab, setActiveTab] = useState<TabType>('home');

  // Sub-view for Theme Selection page (when opening a category or managing a website)
  const [activeCategoryForThemes, setActiveCategoryForThemes] =
    useState<WebCategory | null>(null);

  // User's purchased websites state
  const [websites, setWebsites] = useState<PurchasedWebsite[]>(
    INITIAL_PURCHASED_WEBSITES
  );

  // Currently targeted website for Theme Selection
  const [selectedWebsiteId, setSelectedWebsiteId] = useState<string>(
    INITIAL_PURCHASED_WEBSITES[0]?.id || ''
  );

  // Active theme selection state
  const [activeThemeId, setActiveThemeId] = useState<string>(
    FREE_FIRE_THEMES[0]?.id || 'theme-ff-obsidian'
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

  const triggerToast = useCallback((title: string, subtitle?: string) => {
    const id = Date.now();
    setToast({ id, title, subtitle });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3200);
  }, []);

  // Switch primary tab and exit theme selection sub-view
  const handleSelectTab = (tab: TabType) => {
    setActiveCategoryForThemes(null);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Open a category from Home page
  const handleExploreCategory = (category: WebCategory) => {
    setActiveCategoryForThemes(category);
    const firstMatchingWeb = websites.find((w) => w.categoryId === category.id);
    if (firstMatchingWeb) {
      setSelectedWebsiteId(firstMatchingWeb.id);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Manage a specific website from My Webs
  const handleManageWebsite = (website: PurchasedWebsite) => {
    const category =
      WEB_CATEGORIES.find((c) => c.id === website.categoryId) ||
      WEB_CATEGORIES[0];
    setSelectedWebsiteId(website.id);
    setActiveCategoryForThemes(category);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Apply Theme handler
  const handleApplyTheme = (websiteId: string | null, theme: WebTheme) => {
    setActiveThemeId(theme.id);
    if (websiteId) {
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
    triggerToast(`Applied "${theme.name}"`, 'Theme updated');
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

  // Create a new purchased website
  const handleCreateWebsite = (
    name: string,
    domainPrefix: string,
    themeId: string
  ) => {
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const newSite: PurchasedWebsite = {
      id: `web-0${websites.length + 1}`,
      uniqueCode: `AX-FF-${randomNum}`,
      name,
      categoryId: 'cat-free-fire',
      categoryName: 'Free Fire Webs',
      domain: `aerox.gg/u/${domainPrefix}`,
      status: 'Active',
      appliedThemeId: themeId,
      createdAt: '01 Dec 2026',
      expiresAt: '01 Mar 2027',
    };

    setWebsites((prev) => [newSite, ...prev]);
    setSelectedWebsiteId(newSite.id);
    setActiveCategoryForThemes(null);
    setActiveTab('my-webs');
    triggerToast(
      `Activated ${newSite.name}`,
      `ID: ${newSite.uniqueCode} is now live`
    );
  };

  const getThemeNameById = (themeId: string) => {
    return (
      FREE_FIRE_THEMES.find((t) => t.id === themeId)?.name || 'Obsidian Phantom'
    );
  };

  const isAdmin = userProfile.role === 'admin';

  const activeWebsiteForPreview =
    websites.find((w) => w.id === selectedWebsiteId) || websites[0] || null;

  return (
    <div className="min-h-screen bg-[#000000] text-[#FFFFFF] flex flex-col">
      {/* Sticky Top Header (Strict 3-Zone Contract) */}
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
        primaryActionLabel="New Web"
        showPrimaryAction={isAdmin}
      />

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-24">
        {activeCategoryForThemes ? (
          <ThemeSelectionView
            category={activeCategoryForThemes}
            themes={FREE_FIRE_THEMES}
            userWebsites={websites}
            selectedWebsiteId={selectedWebsiteId}
            activeThemeId={activeThemeId}
            isAdmin={isAdmin}
            onSelectWebsiteId={setSelectedWebsiteId}
            onApplyTheme={handleApplyTheme}
            onPreviewTheme={(theme) => setPreviewTheme(theme)}
            onBack={() => setActiveCategoryForThemes(null)}
            onActivateNewWeb={() => setIsNewWebModalOpen(true)}
          />
        ) : (
          <>
            {activeTab === 'home' && (
              <HomeView
                categories={WEB_CATEGORIES}
                notifiedCategoryIds={notifiedCategoryIds}
                onExploreCategory={handleExploreCategory}
                onToggleNotify={handleToggleNotify}
                onGoToMyWebs={() => handleSelectTab('my-webs')}
                ownedWebsiteCount={websites.length}
              />
            )}

            {activeTab === 'my-webs' && (
              <MyWebsView
                websites={websites}
                themes={FREE_FIRE_THEMES}
                isAdmin={isAdmin}
                onExploreWebs={() => handleSelectTab('home')}
                onOpenNewWebModal={() => setIsNewWebModalOpen(true)}
              />
            )}

            {activeTab === 'stats' && (
              <StatsView
                websites={websites}
                userStats={USER_WEB_STATS}
                onOpenWebsitePreview={(site) => setOpenLinkWebsite(site)}
                onExploreWebs={() => handleSelectTab('home')}
              />
            )}

            {activeTab === 'profile' && (
              <ProfileView
                profile={userProfile}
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
                        data.error || 'Configure Telegram bot secrets to send directly'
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
            )}
          </>
        )}
      </main>

      {/* Fixed Bottom Navigation Bar */}
      <BottomNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        websiteCount={websites.length}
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

      {/* Admin-Only: Activate New Gaming Website Modal */}
      <ActivateWebsiteModal
        isOpen={isAdmin && isNewWebModalOpen}
        themes={FREE_FIRE_THEMES}
        onClose={() => setIsNewWebModalOpen(false)}
        onCreateWebsite={handleCreateWebsite}
      />
    </div>
  );
}
