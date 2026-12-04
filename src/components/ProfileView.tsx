import React, { useState } from 'react';
import {
  User,
  Crown,
  HelpCircle,
  LogOut,
  ChevronRight,
  Copy,
  Check,
  RefreshCw,
  X,
  ShieldCheck,
} from 'lucide-react';
import { TelegramUserProfile } from '../types';

export type ProfileModalType = 'support' | null;

export interface SubscriptionPlanOption {
  id: '7d' | '15d' | '30d';
  duration: string;
  label: string;
  price: string;
  perks: string[];
}

const SUBSCRIPTION_PLANS: SubscriptionPlanOption[] = [
  {
    id: '7d',
    duration: '7 Days',
    label: 'Short-Term Pass',
    price: '₹149',
    perks: ['All 5 Free Fire themes', 'Personal AeroX web link & stats'],
  },
  {
    id: '15d',
    duration: '15 Days',
    label: 'Popular Choice',
    price: '₹249',
    perks: ['All 5 Free Fire themes', 'Instant theme switching & rank tracking'],
  },
  {
    id: '30d',
    duration: '30 Days',
    label: 'Best Value',
    price: '₹399',
    perks: ['All 5 Free Fire themes', 'Full month access & priority support'],
  },
];

interface ProfileViewProps {
  profile: TelegramUserProfile;
  onSelectSubscriptionPlan: (plan: SubscriptionPlanOption) => Promise<void> | void;
  onLogout: () => void;
  onReconnect: () => void;
  isLoggedOut: boolean;
  onReturnToAdmin?: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  onSelectSubscriptionPlan,
  onLogout,
  onReconnect,
  isLoggedOut,
  onReturnToAdmin,
}) => {
  const [copiedId, setCopiedId] = useState(false);
  const [photoError, setPhotoError] = useState(false);
  const [activeModal, setActiveModal] = useState<ProfileModalType>(null);
  const [isSubscriptionOpen, setIsSubscriptionOpen] = useState(false);
  const [isSendingPlan, setIsSendingPlan] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState<'7d' | '15d' | '30d'>('15d');

  const selectedPlan =
    SUBSCRIPTION_PLANS.find((p) => p.id === selectedPlanId) ||
    SUBSCRIPTION_PLANS[1];

  const handleConfirmPlan = async () => {
    if (isSendingPlan) return;
    setIsSendingPlan(true);
    try {
      await onSelectSubscriptionPlan(selectedPlan);
      setIsSubscriptionOpen(false);
    } finally {
      setIsSendingPlan(false);
    }
  };

  const handleCopyTelegramId = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(profile.telegramId).catch(() => {});
    }
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1800);
  };

  if (isLoggedOut) {
    return (
      <div className="bg-[#111111] border border-[#292929] rounded-2xl p-8 sm:p-12 text-center max-w-md mx-auto my-8 space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-[#000000] border border-[#292929] flex items-center justify-center mx-auto">
          <User className="w-6 h-6 text-[#FFFFFF]" />
        </div>
        <div className="space-y-1.5">
          <h1 className="font-display text-xl font-bold text-[#FFFFFF]">
            Telegram Session Disconnected
          </h1>
          <p className="text-sm text-[#A3A3A3]">
            You have signed out of the AeroX Webs Mini App control panel. Reconnect your Telegram session to manage your websites.
          </p>
        </div>
        <button
          type="button"
          onClick={onReconnect}
          className="w-full min-h-[44px] py-2.5 px-5 rounded-xl bg-[#FFFFFF] text-[#000000] hover:bg-[#E5E5E5] font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5 stroke-[2.25px]" />
          <span>Reconnect Telegram Session</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Telegram Identity & Subscription Card */}
        <div className="space-y-5">
          {/* User Identity Card */}
          <div className="bg-[#111111] border border-[#292929] rounded-2xl p-5 space-y-5">
            <div className="flex items-center gap-4">
              {/* Circular User Profile Photo */}
              <div className="w-16 h-16 rounded-full bg-[#000000] border border-[#292929] overflow-hidden flex items-center justify-center shrink-0">
                {profile.photoUrl && !photoError ? (
                  <img
                    src={profile.photoUrl}
                    alt={`${profile.displayName} profile photo`}
                    referrerPolicy="no-referrer"
                    onError={() => setPhotoError(true)}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <User className="w-7 h-7 text-[#FFFFFF] stroke-[1.75px]" />
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <h2 className="font-display text-xl font-bold text-[#FFFFFF] truncate">
                    {profile.displayName}
                  </h2>
                  <span
                    className="inline-flex items-center justify-center w-6 h-6 shrink-0"
                    role="img"
                    aria-label="Verified Telegram account"
                    title="Verified"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      width="24"
                      height="24"
                      fill="none"
                      overflow="visible"
                      aria-hidden="true"
                    >
                      <circle
                        cx="12"
                        cy="12"
                        r="10.6"
                        fill="#2AABEE"
                        fillOpacity="0.28"
                        className="tg-badge-outer"
                      />
                      <circle
                        cx="12"
                        cy="12"
                        r="7.4"
                        fill="#2AABEE"
                        className="tg-badge-inner"
                      />
                      <path
                        d="M8.6 12.2L10.9 14.5L15.6 9.7"
                        pathLength={100}
                        stroke="#04101E"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="tg-badge-check"
                      />
                    </svg>
                  </span>
                </div>
                <p className="text-sm font-mono text-[#A3A3A3] truncate">
                  {profile.username}
                </p>
              </div>
            </div>

            {/* Telegram ID & Subscription Metadata */}
            <div className="pt-4 border-t border-[#292929] space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#A3A3A3]">Telegram ID</span>
                <button
                  type="button"
                  onClick={handleCopyTelegramId}
                  className="inline-flex items-center gap-1.5 font-mono tabular-nums text-[#FFFFFF] hover:text-[#A3A3A3] transition-colors"
                >
                  <span>{profile.telegramId}</span>
                  {copiedId ? (
                    <Check className="w-3.5 h-3.5 text-[#FFFFFF]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-[#A3A3A3]" />
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[#A3A3A3]">Subscription Plan</span>
                <span className="font-semibold text-[#FFFFFF]">
                  AeroX {profile.subscriptionTier} Plan
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[#A3A3A3]">Subscription Expiry</span>
                <span className="font-mono tabular-nums text-[#FFFFFF]">
                  {profile.subscriptionTier === 'Pro'
                    ? profile.subscriptionExpiry
                    : 'No Expiry (Free Tier)'}
                </span>
              </div>
            </div>

            {onReturnToAdmin && (
              <div className="pt-4 border-t border-[#292929]">
                <button
                  type="button"
                  onClick={onReturnToAdmin}
                  className="w-full min-h-[42px] py-2.5 px-4 rounded-xl bg-[#FFFFFF] text-[#000000] hover:bg-[#E5E5E5] active:scale-[0.99] font-semibold text-xs flex items-center justify-center gap-2 transition-all whitespace-nowrap"
                >
                  <ShieldCheck className="w-3.5 h-3.5 stroke-[2.25px]" />
                  <span>Return to Admin Panel</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right 2 Columns: Interactive Settings & Management List */}
        <div className="lg:col-span-2 space-y-5">
          <div className="bg-[#111111] border border-[#292929] rounded-2xl overflow-hidden divide-y divide-[#292929]">
            {/* Subscription (Opens Direct Popup Page) */}
            <button
              type="button"
              onClick={() => setIsSubscriptionOpen(true)}
              className="w-full min-h-[64px] px-5 py-4 flex items-center justify-between gap-4 hover:bg-[#161616] transition-colors text-left"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#000000] border border-[#292929] flex items-center justify-center shrink-0">
                  <Crown className="w-4 h-4 text-[#FFFFFF]" />
                </div>
                <div className="min-w-0">
                  <span className="text-sm font-semibold text-[#FFFFFF] block">
                    Subscription
                  </span>
                  <span className="text-xs text-[#A3A3A3] block truncate">
                    7 Days · 15 Days · 30 Days plans
                  </span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#A3A3A3] shrink-0" />
            </button>

            {/* Help & Support */}
            <button
              type="button"
              onClick={() => setActiveModal('support')}
              className="w-full min-h-[64px] px-5 py-4 flex items-center justify-between gap-4 hover:bg-[#161616] transition-colors text-left"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#000000] border border-[#292929] flex items-center justify-center shrink-0">
                  <HelpCircle className="w-4 h-4 text-[#FFFFFF]" />
                </div>
                <div className="min-w-0">
                  <span className="text-sm font-semibold text-[#FFFFFF] block">
                    Help & Support
                  </span>
                  <span className="text-xs text-[#A3A3A3] block truncate">
                    AeroX Support Bot documentation, custom domain DNS & FAQs
                  </span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#A3A3A3] shrink-0" />
            </button>

            {/* Logout */}
            <button
              type="button"
              onClick={onLogout}
              className="w-full min-h-[64px] px-5 py-4 flex items-center justify-between gap-4 hover:bg-[#161616] transition-colors text-left"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#000000] border border-[#292929] flex items-center justify-center shrink-0">
                  <LogOut className="w-4 h-4 text-[#FFFFFF]" />
                </div>
                <div className="min-w-0">
                  <span className="text-sm font-semibold text-[#FFFFFF] block">
                    Logout
                  </span>
                  <span className="text-xs text-[#A3A3A3] block truncate">
                    Disconnect current Telegram Mini App webview session
                  </span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#A3A3A3] shrink-0" />
            </button>
          </div>

          {/* Support Drawer */}
          {activeModal === 'support' && (
            <div className="bg-[#111111] border border-[#FFFFFF] rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-[#FFFFFF]">
                  AeroX Help & Support
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="text-xs text-[#A3A3A3] hover:text-[#FFFFFF]"
                >
                  Close
                </button>
              </div>
              <div className="space-y-2 text-xs text-[#A3A3A3]">
                <p>
                  • <strong className="text-[#FFFFFF]">Instant Theme Sync:</strong> Applying a theme updates your gaming website edge cache within 3 seconds.
                </p>
                <p>
                  • <strong className="text-[#FFFFFF]">Support Desk:</strong> Reach out via @AeroXSupportBot inside Telegram quoting your Telegram ID ({profile.telegramId}).
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Direct Centered Popup Page: Subscription Plans (7 Days, 15 Days, 30 Days) */}
      {isSubscriptionOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="subscription-popup-title"
          onClick={() => !isSendingPlan && setIsSubscriptionOpen(false)}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#111111] border border-[#292929] rounded-2xl overflow-hidden shadow-2xl"
          >
            {/* Popup Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#292929]">
              <div className="space-y-0.5">
                <h2
                  id="subscription-popup-title"
                  className="font-display text-lg font-bold text-[#FFFFFF]"
                >
                  Subscription Plans
                </h2>
                <p className="text-xs text-[#A3A3A3]">
                  Current: AeroX {profile.subscriptionTier} · Valid until {profile.subscriptionExpiry}
                </p>
              </div>
              <button
                type="button"
                disabled={isSendingPlan}
                onClick={() => setIsSubscriptionOpen(false)}
                aria-label="Close subscription plans"
                className="w-10 h-10 rounded-xl bg-[#000000] border border-[#292929] hover:border-[#FFFFFF] flex items-center justify-center text-[#A3A3A3] hover:text-[#FFFFFF] transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Plans List: 7 Days, 15 Days, 30 Days */}
            <div className="p-5 space-y-3 max-h-[68vh] overflow-y-auto">
              {SUBSCRIPTION_PLANS.map((plan) => {
                const isSelected = plan.id === selectedPlanId;
                return (
                  <button
                    key={plan.id}
                    type="button"
                    onClick={() => setSelectedPlanId(plan.id)}
                    className={`w-full text-left p-4 rounded-2xl border transition-colors ${
                      isSelected
                        ? 'bg-[#000000] border-[#FFFFFF]'
                        : 'bg-[#0A0A0A] border-[#292929] hover:border-[#525252]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-display text-base font-bold text-[#FFFFFF]">
                            {plan.duration}
                          </span>
                          <span aria-hidden="true" className="text-[#525252]">·</span>
                          <span className="text-xs text-[#A3A3A3]">{plan.label}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#A3A3A3]">
                          {plan.perks.map((perk, idx) => (
                            <React.Fragment key={perk}>
                              <span>{perk}</span>
                              {idx < plan.perks.length - 1 && (
                                <span aria-hidden="true">·</span>
                              )}
                            </React.Fragment>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="font-mono text-base font-bold tabular-nums text-[#FFFFFF]">
                          {plan.price}
                        </span>
                        <span
                          className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${
                            isSelected
                              ? 'bg-[#FFFFFF] border-[#FFFFFF] text-[#000000]'
                              : 'border-[#525252] text-transparent'
                          }`}
                        >
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Footer Action */}
            <div className="px-5 pb-5 pt-3 space-y-2.5 border-t border-[#292929]">
              <button
                type="button"
                disabled={isSendingPlan}
                onClick={handleConfirmPlan}
                className="w-full min-h-[46px] py-2.5 px-4 rounded-xl bg-[#FFFFFF] text-[#000000] hover:bg-[#E5E5E5] disabled:opacity-60 active:scale-[0.99] font-semibold text-xs flex items-center justify-center transition-all whitespace-nowrap shrink-0"
              >
                {isSendingPlan
                  ? 'Sending request to bot...'
                  : `Continue with ${selectedPlan.duration} Plan (${selectedPlan.price})`}
              </button>
              <p className="text-[11px] text-center text-[#A3A3A3]">
                Request is sent directly to your Telegram Bot
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
