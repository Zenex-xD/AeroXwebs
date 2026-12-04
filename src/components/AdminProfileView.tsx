import React, { useState, useEffect, useCallback } from 'react';
import {
  User,
  Copy,
  Check,
  Save,
  Send,
  Server,
  Database,
  RefreshCw,
  LogOut,
  Eye,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import {
  TelegramUserProfile,
  WebCategory,
  ManagedUser,
  BroadcastRecord,
  SystemStatusInfo,
} from '../types';

interface AdminProfileViewProps {
  profile: TelegramUserProfile;
  authToken: string;
  categories: WebCategory[];
  users: ManagedUser[];
  broadcastHistory: BroadcastRecord[];
  onSavePricing: (pricingMap: Record<string, number>) => Promise<void>;
  onSendBroadcast: (message: string, audience: 'all' | 'active') => Promise<boolean>;
  onSwitchToUserPreview: () => void;
  onLogout: () => void;
  onReconnect: () => void;
  isLoggedOut: boolean;
}

function formatUptime(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  if (mins < 60) return `${mins}m ${seconds % 60}s`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m`;
}

export const AdminProfileView: React.FC<AdminProfileViewProps> = ({
  profile,
  authToken,
  categories,
  users,
  broadcastHistory,
  onSavePricing,
  onSendBroadcast,
  onSwitchToUserPreview,
  onLogout,
  onReconnect,
  isLoggedOut,
}) => {
  const [copiedId, setCopiedId] = useState(false);
  const [photoError, setPhotoError] = useState(false);

  // Global Pricing Form State
  const [priceInputs, setPriceInputs] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    categories.forEach((c) => {
      initial[c.id] = String(c.monthlyPrice);
    });
    return initial;
  });
  const [isSavingPricing, setIsSavingPricing] = useState(false);

  // Broadcast Form State
  const [broadcastMessage, setBroadcastMessage] = useState('');
  const [broadcastAudience, setBroadcastAudience] = useState<'all' | 'active'>('all');
  const [isSendingBroadcast, setIsSendingBroadcast] = useState(false);

  // Live System Status State
  const [systemStatus, setSystemStatus] = useState<SystemStatusInfo | null>(null);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);

  useEffect(() => {
    const synced: Record<string, string> = {};
    categories.forEach((c) => {
      synced[c.id] = String(c.monthlyPrice);
    });
    setPriceInputs(synced);
  }, [categories]);

  const fetchSystemStatus = useCallback(async () => {
    if (!authToken) return;
    setIsCheckingStatus(true);
    try {
      const res = await fetch('/api/admin/system-status', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = (await res.json()) as { ok?: boolean; status?: SystemStatusInfo };
      if (res.ok && data.ok && data.status) {
        setSystemStatus(data.status);
      } else {
        setSystemStatus({
          serverOnline: false,
          uptimeSeconds: 0,
          databaseStatus: 'Error',
          telegramBotConfigured: false,
          checkedAt: new Date().toISOString(),
        });
      }
    } catch {
      setSystemStatus({
        serverOnline: false,
        uptimeSeconds: 0,
        databaseStatus: 'Error',
        telegramBotConfigured: false,
        checkedAt: new Date().toISOString(),
      });
    } finally {
      setIsCheckingStatus(false);
    }
  }, [authToken]);

  useEffect(() => {
    fetchSystemStatus();
  }, [fetchSystemStatus]);

  const handleCopyTelegramId = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(profile.telegramId).catch(() => {});
    }
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1600);
  };

  const handleSubmitPricing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingPricing) return;
    const numericPricing: Record<string, number> = {};
    for (const cat of categories) {
      const parsed = Math.max(0, Math.round(Number(priceInputs[cat.id] || 0)));
      numericPricing[cat.id] = Number.isFinite(parsed) ? parsed : cat.monthlyPrice;
    }
    setIsSavingPricing(true);
    try {
      await onSavePricing(numericPricing);
    } finally {
      setIsSavingPricing(false);
    }
  };

  const handleSubmitBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSendingBroadcast || !broadcastMessage.trim()) return;
    setIsSendingBroadcast(true);
    try {
      const sent = await onSendBroadcast(broadcastMessage.trim(), broadcastAudience);
      if (sent) {
        setBroadcastMessage('');
      }
    } finally {
      setIsSendingBroadcast(false);
    }
  };

  if (isLoggedOut) {
    return (
      <div className="bg-[#111111] border border-[#292929] rounded-2xl p-8 sm:p-12 text-center max-w-md mx-auto my-8 space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-[#000000] border border-[#292929] flex items-center justify-center mx-auto">
          <User className="w-6 h-6 text-[#FFFFFF]" />
        </div>
        <div className="space-y-1.5">
          <h1 className="font-display text-xl font-bold text-[#FFFFFF]">
            Admin Session Disconnected
          </h1>
          <p className="text-sm text-[#888888]">
            You have signed out of the AeroX Webs Admin Control Panel. Reconnect your Telegram session to manage users and websites.
          </p>
        </div>
        <button
          type="button"
          onClick={onReconnect}
          className="w-full min-h-[44px] py-2.5 px-5 rounded-xl bg-[#FFFFFF] text-[#000000] hover:bg-[#E5E5E5] font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5 stroke-[2.25px]" />
          <span>Reconnect Admin Session</span>
        </button>
      </div>
    );
  }

  const activeUsersCount = users.filter((u) => u.status === 'Active').length;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        {/* Column 1: Admin Info & System Status */}
        <div className="space-y-5">
          {/* Admin Info Card */}
          <section
            aria-label="Admin Info"
            className="bg-[#111111] border border-[#292929] rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-14 h-14 rounded-full bg-[#000000] border border-[#292929] overflow-hidden flex items-center justify-center shrink-0">
                {profile.photoUrl && !photoError ? (
                  <img
                    src={profile.photoUrl}
                    alt={`${profile.displayName} avatar`}
                    referrerPolicy="no-referrer"
                    onError={() => setPhotoError(true)}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <User className="w-6 h-6 text-[#FFFFFF]" />
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-0.5">
                <h1 className="font-display text-lg font-bold text-[#FFFFFF] truncate">
                  {profile.displayName}
                </h1>
                <p className="text-xs font-mono text-[#888888] truncate">
                  {profile.username} · Admin
                </p>
              </div>
            </div>

            <div className="pt-3.5 border-t border-[#292929] space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#888888]">Admin ID</span>
                <button
                  type="button"
                  onClick={handleCopyTelegramId}
                  className="inline-flex items-center gap-1.5 font-mono tabular-nums text-[#FFFFFF] hover:text-[#888888] transition-colors"
                >
                  <span>{profile.telegramId}</span>
                  {copiedId ? (
                    <Check className="w-3.5 h-3.5 text-[#FFFFFF]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-[#888888]" />
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[#888888]">Node Region</span>
                <span className="text-[#FFFFFF] font-medium truncate">
                  {profile.region}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[#888888]">Access Role</span>
                <span className="text-[#FFFFFF] font-semibold">Owner / Admin</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onSwitchToUserPreview}
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#000000] border border-[#292929] hover:border-[#FFFFFF] text-xs font-medium text-[#FFFFFF] flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <Eye className="w-3.5 h-3.5 text-[#888888]" />
              <span>Preview User View</span>
            </button>
          </section>

          {/* System Status & Session Logout */}
          <section
            aria-label="System Status"
            className="bg-[#111111] border border-[#292929] rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#FFFFFF]">
                System Status
              </h2>
              <button
                type="button"
                disabled={isCheckingStatus}
                onClick={fetchSystemStatus}
                className="text-xs text-[#888888] hover:text-[#FFFFFF] inline-flex items-center gap-1 transition-colors disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isCheckingStatus ? 'animate-spin' : ''}`} />
                <span>Check</span>
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#888888] inline-flex items-center gap-1.5">
                  <Server className="w-3.5 h-3.5 text-[#FFFFFF]" />
                  <span>Server Status</span>
                </span>
                <span className="inline-flex items-center gap-1 font-medium text-[#FFFFFF] font-mono tabular-nums">
                  {systemStatus?.serverOnline ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#FFFFFF]" />
                      <span>Online · {formatUptime(systemStatus.uptimeSeconds)}</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-3.5 h-3.5 text-[#888888]" />
                      <span>{isCheckingStatus ? 'Checking...' : 'Offline'}</span>
                    </>
                  )}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[#888888] inline-flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5 text-[#FFFFFF]" />
                  <span>Database Sync</span>
                </span>
                <span className="font-medium text-[#FFFFFF]">
                  {systemStatus?.databaseStatus || 'Checking...'}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[#888888]">Telegram Bot API</span>
                <span className="font-medium text-[#FFFFFF]">
                  {systemStatus
                    ? systemStatus.telegramBotConfigured
                      ? 'Connected'
                      : 'Token Pending'
                    : 'Checking...'}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-[#292929]">
              <button
                type="button"
                onClick={onLogout}
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#000000] border border-[#292929] hover:border-[#FFFFFF] text-xs font-semibold text-[#FFFFFF] flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5 text-[#888888]" />
                <span>Session Logout</span>
              </button>
            </div>
          </section>
        </div>

        {/* Columns 2 & 3: Global Pricing Settings + Telegram Broadcast Tool */}
        <div className="lg:col-span-2 space-y-5">
          {/* Global Pricing Settings */}
          <form
            onSubmit={handleSubmitPricing}
            aria-label="Global Pricing Settings"
            className="bg-[#111111] border border-[#292929] rounded-2xl p-5 space-y-4"
          >
            <div className="space-y-0.5">
              <h2 className="font-display text-base font-bold text-[#FFFFFF]">
                Global Pricing Settings
              </h2>
              <p className="text-xs text-[#888888]">
                Update monthly subscription rates (INR) per web collection without editing code.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="bg-[#000000] border border-[#292929] rounded-xl p-3.5 space-y-2"
                >
                  <label
                    htmlFor={`price-${cat.id}`}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="font-semibold text-[#FFFFFF]">{cat.name}</span>
                    <span className="text-[#888888]">Monthly</span>
                  </label>
                  <div className="relative flex items-center">
                    <span className="absolute left-3 text-sm font-mono text-[#888888]">₹</span>
                    <input
                      id={`price-${cat.id}`}
                      type="number"
                      min={0}
                      max={100000}
                      required
                      value={priceInputs[cat.id] ?? ''}
                      onChange={(e) =>
                        setPriceInputs((prev) => ({
                          ...prev,
                          [cat.id]: e.target.value,
                        }))
                      }
                      className="w-full min-h-[40px] pl-7 pr-12 py-1.5 rounded-lg bg-[#111111] border border-[#292929] focus:border-[#FFFFFF] focus:outline-none font-mono tabular-nums text-sm font-semibold text-[#FFFFFF]"
                    />
                    <span className="absolute right-3 text-[11px] text-[#888888]">/mo</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={isSavingPricing}
                className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-[#FFFFFF] text-[#000000] hover:bg-[#E5E5E5] active:scale-[0.99] disabled:opacity-60 text-xs font-semibold flex items-center justify-center gap-2 transition-all whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSavingPricing ? 'Saving Rates...' : 'Save Pricing Changes'}</span>
              </button>
            </div>
          </form>

          {/* Telegram Broadcast Tool */}
          <form
            onSubmit={handleSubmitBroadcast}
            aria-label="Telegram Broadcast Tool"
            className="bg-[#111111] border border-[#292929] rounded-2xl p-5 space-y-4"
          >
            <div className="space-y-0.5">
              <h2 className="font-display text-base font-bold text-[#FFFFFF]">
                Telegram Broadcast System
              </h2>
              <p className="text-xs text-[#888888]">
                Send an announcement directly through your Telegram bot to all registered users.
              </p>
            </div>

            {/* Audience Selector */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setBroadcastAudience('all')}
                className={`min-h-[40px] px-3 py-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                  broadcastAudience === 'all'
                    ? 'bg-[#FFFFFF] text-[#000000]'
                    : 'bg-[#000000] border border-[#292929] text-[#888888] hover:text-[#FFFFFF]'
                }`}
              >
                All Users ({users.length})
              </button>
              <button
                type="button"
                onClick={() => setBroadcastAudience('active')}
                className={`min-h-[40px] px-3 py-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                  broadcastAudience === 'active'
                    ? 'bg-[#FFFFFF] text-[#000000]'
                    : 'bg-[#000000] border border-[#292929] text-[#888888] hover:text-[#FFFFFF]'
                }`}
              >
                Active Only ({activeUsersCount})
              </button>
            </div>

            {/* Message Input */}
            <div className="space-y-1.5">
              <label htmlFor="broadcast-message" className="sr-only">
                Broadcast message
              </label>
              <textarea
                id="broadcast-message"
                rows={4}
                maxLength={1000}
                required
                placeholder="Type your announcement, new theme drop, or offer update..."
                value={broadcastMessage}
                onChange={(e) => setBroadcastMessage(e.target.value)}
                className="w-full p-3.5 rounded-xl bg-[#000000] border border-[#292929] focus:border-[#FFFFFF] focus:outline-none text-xs sm:text-sm text-[#FFFFFF] placeholder:text-[#666666] resize-none"
              />
              <div className="flex items-center justify-between text-[11px] text-[#888888]">
                <span>Delivered via AeroX Telegram Bot</span>
                <span className="font-mono tabular-nums">{broadcastMessage.length}/1000</span>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSendingBroadcast || !broadcastMessage.trim()}
                className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-[#FFFFFF] text-[#000000] hover:bg-[#E5E5E5] active:scale-[0.99] disabled:opacity-50 text-xs font-semibold flex items-center justify-center gap-2 transition-all whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSendingBroadcast ? 'Broadcasting...' : 'Send Broadcast'}</span>
              </button>
            </div>

            {/* Recent Broadcast Log */}
            {broadcastHistory.length > 0 && (
              <div className="pt-4 border-t border-[#292929] space-y-2.5">
                <span className="text-xs font-semibold text-[#FFFFFF] block">
                  Recent Broadcasts
                </span>
                <div className="space-y-2">
                  {broadcastHistory.slice(0, 3).map((item) => (
                    <div
                      key={item.id}
                      className="p-3 rounded-xl bg-[#000000] border border-[#292929] space-y-1"
                    >
                      <p className="text-xs text-[#FFFFFF] line-clamp-2">{item.message}</p>
                      <p className="text-[11px] text-[#888888] font-mono tabular-nums">
                        {item.recipientCount} recipients ·{' '}
                        {item.audience === 'active' ? 'Active Users' : 'All Users'} · {item.sentAt}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};
