import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  Users,
  X,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { ManagedUser, PurchasedWebsite, WebCategory } from '../types';

interface AdminUsersViewProps {
  users: ManagedUser[];
  websites?: PurchasedWebsite[];
  categories?: WebCategory[];
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onToggleBlockUser: (userId: string) => void | Promise<void>;
  onExtendSubscription: (
    userId: string,
    days: number,
    categoryId?: string
  ) => void | Promise<void>;
}

const EXTENSION_OPTIONS: { days: 7 | 15 | 30; label: string }[] = [
  { days: 7, label: '7 Days' },
  { days: 15, label: '15 Days' },
  { days: 30, label: '30 Days' },
];

const AVATAR_GRADIENTS = [
  'from-sky-500 to-blue-600',
  'from-emerald-500 to-teal-600',
  'from-violet-500 to-purple-600',
  'from-amber-500 to-orange-600',
  'from-rose-500 to-pink-600',
  'from-cyan-500 to-indigo-600',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getAvatarGradient(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) % AVATAR_GRADIENTS.length;
  }
  return AVATAR_GRADIENTS[Math.abs(hash) % AVATAR_GRADIENTS.length];
}

function parseDateSafe(value: string): Date | null {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function formatReadableDate(value: string): string {
  const date = parseDateSafe(value);
  if (!date) return value || '—';
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function getDerivedUserStatus(user: ManagedUser): 'Active' | 'Expired' | 'Blocked' {
  if (user.status === 'Blocked') return 'Blocked';
  const exp = parseDateSafe(user.expiresAt);
  if (!exp) return 'Expired';
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  return exp.getTime() < todayStart.getTime() ? 'Expired' : 'Active';
}

function calculateNewValidTill(currentExpiry: string, daysToAdd: number): string {
  const now = new Date();
  const parsed = Date.parse(currentExpiry);
  const baseDate =
    !Number.isNaN(parsed) && parsed > now.getTime() ? new Date(parsed) : now;
  const nextDate = new Date(
    baseDate.getTime() + daysToAdd * 24 * 60 * 60 * 1000
  );
  return nextDate.toISOString().slice(0, 10);
}

interface UserAvatarProps {
  user: ManagedUser;
  size?: 'sm' | 'md';
}

const UserAvatar: React.FC<UserAvatarProps> = ({ user, size = 'md' }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const dimensions = size === 'sm' ? 'w-9 h-9 text-xs' : 'w-10 h-10 text-xs';

  if (user.photoUrl && !imgFailed) {
    return (
      <img
        src={user.photoUrl}
        alt={user.displayName}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${dimensions} rounded-full object-cover border border-[#292929] shrink-0`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`${dimensions} rounded-full bg-gradient-to-br ${getAvatarGradient(
        user.telegramId || user.id
      )} text-[#FFFFFF] font-semibold flex items-center justify-center border border-[#292929] shrink-0 select-none`}
    >
      {getInitials(user.displayName)}
    </div>
  );
};

export const AdminUsersView: React.FC<AdminUsersViewProps> = ({
  users,
  isLoading = false,
  error = null,
  onRetry,
  onToggleBlockUser,
  onExtendSubscription,
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  // Extend Plan modal state
  const [extendTargetId, setExtendTargetId] = useState<string | null>(null);
  const [selectedDays, setSelectedDays] = useState<7 | 15 | 30 | null>(null);
  const [isSubmittingExtend, setIsSubmittingExtend] = useState(false);
  const [extendError, setExtendError] = useState<string | null>(null);

  // Block / Unblock confirmation modal state
  const [blockTargetId, setBlockTargetId] = useState<string | null>(null);
  const [isSubmittingBlock, setIsSubmittingBlock] = useState(false);
  const [blockError, setBlockError] = useState<string | null>(null);

  const extendTargetUser = useMemo(
    () => users.find((u) => u.id === extendTargetId) || null,
    [users, extendTargetId]
  );

  const blockTargetUser = useMemo(
    () => users.find((u) => u.id === blockTargetId) || null,
    [users, blockTargetId]
  );

  // Sort latest joined users first, then filter by username, displayName, or telegramId
  const filteredUsers = useMemo(() => {
    const sorted = [...users].sort((a, b) => {
      const timeA = Date.parse(a.joinedDate);
      const timeB = Date.parse(b.joinedDate);
      if (!Number.isNaN(timeA) && !Number.isNaN(timeB)) {
        return timeB - timeA;
      }
      return b.id.localeCompare(a.id);
    });

    const q = searchQuery.trim().toLowerCase();
    if (!q) return sorted;

    return sorted.filter((u) => {
      const normalizedUsername = u.username.toLowerCase();
      return (
        u.displayName.toLowerCase().includes(q) ||
        normalizedUsername.includes(q) ||
        normalizedUsername.replace(/^@/, '').includes(q.replace(/^@/, '')) ||
        u.telegramId.toLowerCase().includes(q)
      );
    });
  }, [users, searchQuery]);

  // Close open modals on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (extendTargetId && !isSubmittingExtend) {
        setExtendTargetId(null);
        setSelectedDays(null);
        setExtendError(null);
      } else if (blockTargetId && !isSubmittingBlock) {
        setBlockTargetId(null);
        setBlockError(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [extendTargetId, isSubmittingExtend, blockTargetId, isSubmittingBlock]);

  const openExtendModal = (user: ManagedUser) => {
    setExtendTargetId(user.id);
    setSelectedDays(null);
    setExtendError(null);
  };

  const closeExtendModal = () => {
    if (isSubmittingExtend) return;
    setExtendTargetId(null);
    setSelectedDays(null);
    setExtendError(null);
  };

  const handleConfirmExtension = async () => {
    if (!extendTargetUser || !selectedDays || isSubmittingExtend) return;
    setIsSubmittingExtend(true);
    setExtendError(null);
    try {
      await onExtendSubscription(extendTargetUser.id, selectedDays);
      setExtendTargetId(null);
      setSelectedDays(null);
    } catch (err) {
      setExtendError(
        err instanceof Error ? err.message : 'Failed to extend subscription.'
      );
    } finally {
      setIsSubmittingExtend(false);
    }
  };

  const openBlockModal = (user: ManagedUser) => {
    setBlockTargetId(user.id);
    setBlockError(null);
  };

  const closeBlockModal = () => {
    if (isSubmittingBlock) return;
    setBlockTargetId(null);
    setBlockError(null);
  };

  const handleConfirmBlockToggle = async () => {
    if (!blockTargetUser || isSubmittingBlock) return;
    setIsSubmittingBlock(true);
    setBlockError(null);
    try {
      await onToggleBlockUser(blockTargetUser.id);
      setBlockTargetId(null);
    } catch (err) {
      setBlockError(
        err instanceof Error ? err.message : 'Failed to update user status.'
      );
    } finally {
      setIsSubmittingBlock(false);
    }
  };

  const calculatedNewExpiry =
    extendTargetUser && selectedDays
      ? calculateNewValidTill(extendTargetUser.expiresAt, selectedDays)
      : null;

  return (
    <div className="space-y-4 max-w-2xl mx-auto">
      {/* 1. PAGE HEADER */}
      <div className="space-y-3">
        <div className="flex items-baseline justify-between gap-3">
          <h1 className="font-display text-xl font-bold tracking-tight text-[#FFFFFF]">
            Users
          </h1>
          <span className="text-xs font-mono tabular-nums text-[#999999]">
            {users.length} {users.length === 1 ? 'Registered User' : 'Registered Users'}
          </span>
        </div>

        {/* Compact Search Bar */}
        <div className="relative">
          <Search className="w-4 h-4 text-[#999999] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by username, name or Telegram ID..."
            aria-label="Search users"
            className="w-full h-10 pl-10 pr-9 rounded-xl bg-[#111111] border border-[#292929] focus:border-[#FFFFFF] focus:outline-none text-xs text-[#FFFFFF] placeholder:text-[#666666] transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-[#999999] hover:text-[#FFFFFF] absolute right-1.5 top-1/2 -translate-y-1/2 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 2. USER LIST (Loading / Error / Empty / Cards) */}
      {isLoading ? (
        <div className="space-y-3" aria-busy="true" aria-label="Loading users">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="bg-[#111111] border border-[#292929] rounded-2xl p-4 space-y-3.5 animate-pulse"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#1F1F1F]" />
                  <div className="space-y-1.5">
                    <div className="h-3.5 w-28 rounded bg-[#1F1F1F]" />
                    <div className="h-3 w-20 rounded bg-[#1A1A1A]" />
                  </div>
                </div>
                <div className="h-5 w-16 rounded-full bg-[#1F1F1F]" />
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2.5 border-t border-[#292929]">
                <div className="h-7 rounded bg-[#1A1A1A]" />
                <div className="h-7 rounded bg-[#1A1A1A]" />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="h-9 rounded-xl bg-[#1F1F1F]" />
                <div className="h-9 rounded-xl bg-[#1A1A1A]" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="bg-[#111111] border border-[#292929] rounded-2xl p-6 text-center space-y-3">
          <AlertCircle className="w-6 h-6 text-red-400 mx-auto" />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[#FFFFFF]">
              Failed to load users
            </p>
            <p className="text-xs text-[#999999]">{error}</p>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="min-h-[38px] px-4 py-2 rounded-xl bg-[#FFFFFF] text-[#000000] hover:bg-[#E5E5E5] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Try Again</span>
            </button>
          )}
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="bg-[#111111] border border-[#292929] rounded-2xl p-8 text-center space-y-2.5">
          <Users className="w-6 h-6 text-[#999999] mx-auto" />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[#FFFFFF]">
              {searchQuery.trim() ? 'No matching users found' : 'No registered users yet'}
            </p>
            <p className="text-xs text-[#999999]">
              {searchQuery.trim()
                ? 'Check the username, display name, or Telegram ID and try again.'
                : 'Users who start your Telegram bot will appear here.'}
            </p>
          </div>
          {searchQuery.trim() && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="mt-1 px-3.5 py-1.5 rounded-lg bg-[#000000] border border-[#292929] hover:border-[#FFFFFF] text-xs text-[#FFFFFF] transition-colors"
            >
              Clear Search
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredUsers.map((user) => {
            const derivedStatus = getDerivedUserStatus(user);
            const isBlocked = derivedStatus === 'Blocked';

            const badgeStyles =
              derivedStatus === 'Active'
                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                : derivedStatus === 'Expired'
                  ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                  : 'bg-red-500/15 text-red-400 border-red-500/30';

            const dotStyles =
              derivedStatus === 'Active'
                ? 'bg-emerald-400'
                : derivedStatus === 'Expired'
                  ? 'bg-amber-400'
                  : 'bg-red-400';

            return (
              <article
                key={user.id}
                className="bg-[#111111] border border-[#292929] rounded-2xl p-3.5 sm:p-4 space-y-3.5"
              >
                {/* Top Row: PFP, Display Name, Username & Status Badge */}
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <UserAvatar user={user} />
                    <div className="min-w-0">
                      <h2 className="text-sm font-semibold text-[#FFFFFF] truncate leading-snug">
                        {user.displayName}
                      </h2>
                      <p className="text-xs font-mono text-[#999999] truncate leading-snug">
                        {user.username}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium shrink-0 ${badgeStyles}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${dotStyles}`} />
                    <span>{derivedStatus}</span>
                  </span>
                </div>

                {/* Information Row: Joined Date & Valid Till */}
                <div className="pt-3 border-t border-[#292929] grid grid-cols-2 gap-3">
                  <div className="min-w-0">
                    <span className="text-[11px] text-[#999999] block">
                      Joined Date
                    </span>
                    <span className="text-xs font-medium text-[#FFFFFF] tabular-nums block truncate mt-0.5">
                      {formatReadableDate(user.joinedDate)}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] text-[#999999] block">
                      Valid Till
                    </span>
                    <span
                      className={`text-xs font-medium tabular-nums block truncate mt-0.5 ${
                        derivedStatus === 'Expired'
                          ? 'text-amber-400'
                          : 'text-[#FFFFFF]'
                      }`}
                    >
                      {formatReadableDate(user.expiresAt)}
                    </span>
                  </div>
                </div>

                {/* Action Row: Extend Plan & Block / Unblock */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => openExtendModal(user)}
                    className="h-9 px-3 rounded-xl bg-[#FFFFFF] text-[#000000] hover:bg-[#E5E5E5] active:scale-[0.98] text-xs font-semibold flex items-center justify-center transition-all whitespace-nowrap"
                  >
                    Extend Plan
                  </button>

                  {isBlocked ? (
                    <button
                      type="button"
                      onClick={() => openBlockModal(user)}
                      className="h-9 px-3 rounded-xl bg-emerald-950/50 border border-emerald-800/60 text-emerald-400 hover:bg-emerald-950/80 hover:border-emerald-500/60 active:scale-[0.98] text-xs font-semibold flex items-center justify-center transition-all whitespace-nowrap"
                    >
                      Unblock
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openBlockModal(user)}
                      className="h-9 px-3 rounded-xl bg-red-950/45 border border-red-900/60 text-red-400 hover:bg-red-950/80 hover:border-red-500/60 active:scale-[0.98] text-xs font-semibold flex items-center justify-center transition-all whitespace-nowrap"
                    >
                      Block
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* 3. EXTEND PLAN POPUP (Centered Modal) */}
      {extendTargetUser && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="extend-plan-modal-title"
          onClick={closeExtendModal}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-[#111111] border border-[#292929] rounded-2xl overflow-hidden shadow-2xl"
          >
            {/* Header with Top-Right Close Button */}
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-[#292929]">
              <h2
                id="extend-plan-modal-title"
                className="font-display text-base font-bold text-[#FFFFFF]"
              >
                Extend Plan
              </h2>
              <button
                type="button"
                disabled={isSubmittingExtend}
                onClick={closeExtendModal}
                aria-label="Close Extend Plan modal"
                className="w-8 h-8 rounded-lg bg-[#000000] border border-[#292929] hover:border-[#FFFFFF] disabled:opacity-50 flex items-center justify-center text-[#999999] hover:text-[#FFFFFF] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-4">
              {/* User PFP, Name & Current Valid Till */}
              <div className="flex items-center gap-3 p-3 rounded-xl bg-[#000000] border border-[#292929]">
                <UserAvatar user={extendTargetUser} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#FFFFFF] truncate">
                    {extendTargetUser.displayName}
                  </p>
                  <p className="text-xs text-[#999999] mt-0.5">
                    Current Valid Till:{' '}
                    <span className="text-[#FFFFFF] font-medium tabular-nums">
                      {formatReadableDate(extendTargetUser.expiresAt)}
                    </span>
                  </p>
                </div>
              </div>

              {/* Section: Select Extension (Exactly 7, 15, 30 Days) */}
              <div className="space-y-2">
                <span className="text-xs font-medium text-[#999999] block">
                  Select Extension
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {EXTENSION_OPTIONS.map((option) => {
                    const isSelected = selectedDays === option.days;
                    return (
                      <button
                        key={option.days}
                        type="button"
                        disabled={isSubmittingExtend}
                        onClick={() => setSelectedDays(option.days)}
                        className={`h-10 px-2 rounded-xl text-xs font-semibold border transition-all whitespace-nowrap ${
                          isSelected
                            ? 'bg-[#FFFFFF] text-[#000000] border-[#FFFFFF]'
                            : 'bg-[#000000] text-[#FFFFFF] border-[#292929] hover:border-[#666666]'
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Calculated New Valid Till Preview */}
              {calculatedNewExpiry && (
                <div className="px-3.5 py-2.5 rounded-xl bg-[#000000] border border-[#292929] flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#999999]">New Valid Till:</span>
                  <span className="font-semibold text-emerald-400 tabular-nums">
                    {formatReadableDate(calculatedNewExpiry)}
                  </span>
                </div>
              )}

              {extendError && (
                <p className="text-xs text-red-400">{extendError}</p>
              )}

              {/* Primary Confirm Button */}
              <button
                type="button"
                disabled={!selectedDays || isSubmittingExtend}
                onClick={handleConfirmExtension}
                className="w-full h-10 px-4 rounded-xl bg-[#FFFFFF] text-[#000000] hover:bg-[#E5E5E5] disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.99] text-xs font-semibold transition-all"
              >
                {isSubmittingExtend ? 'Updating...' : 'Confirm Extension'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. BLOCK / UNBLOCK CONFIRMATION POPUP (Centered Modal) */}
      {blockTargetUser && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="block-user-modal-title"
          onClick={closeBlockModal}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-[#111111] border border-[#292929] rounded-2xl p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center gap-3">
              <UserAvatar user={blockTargetUser} size="sm" />
              <div className="min-w-0">
                <h2
                  id="block-user-modal-title"
                  className="font-display text-base font-bold text-[#FFFFFF] truncate"
                >
                  {blockTargetUser.displayName}
                </h2>
                <p className="text-xs font-mono text-[#999999] truncate">
                  {blockTargetUser.username}
                </p>
              </div>
            </div>

            <p className="text-sm text-[#FFFFFF] leading-relaxed">
              {blockTargetUser.status === 'Blocked'
                ? 'Are you sure you want to unblock this user?'
                : 'Are you sure you want to block this user?'}
            </p>

            {blockError && <p className="text-xs text-red-400">{blockError}</p>}

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                disabled={isSubmittingBlock}
                onClick={closeBlockModal}
                className="h-10 px-3 rounded-xl bg-[#000000] border border-[#292929] hover:border-[#FFFFFF] disabled:opacity-50 text-xs font-semibold text-[#FFFFFF] transition-colors"
              >
                Cancel
              </button>

              {blockTargetUser.status === 'Blocked' ? (
                <button
                  type="button"
                  disabled={isSubmittingBlock}
                  onClick={handleConfirmBlockToggle}
                  className="h-10 px-3 rounded-xl bg-[#FFFFFF] text-[#000000] hover:bg-[#E5E5E5] disabled:opacity-50 text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  {isSubmittingBlock ? 'Unblocking...' : 'Confirm Unblock'}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isSubmittingBlock}
                  onClick={handleConfirmBlockToggle}
                  className="h-10 px-3 rounded-xl bg-red-600 text-[#FFFFFF] hover:bg-red-500 disabled:opacity-50 text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  {isSubmittingBlock ? 'Blocking...' : 'Confirm Block'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
