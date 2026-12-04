import React, { useState } from 'react';
import {
  Globe,
  Trophy,
  Copy,
  Check,
  ArrowUpRight,
  Eye,
  Share2,
} from 'lucide-react';
import { PurchasedWebsite, UserWebStats } from '../types';

interface StatsViewProps {
  websites: PurchasedWebsite[];
  userStats: UserWebStats;
  onOpenWebsitePreview: (website: PurchasedWebsite) => void;
  onExploreWebs: () => void;
}

export const StatsView: React.FC<StatsViewProps> = ({
  websites,
  userStats,
  onOpenWebsitePreview,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [selectedDayIndex, setSelectedDayIndex] = useState<number>(
    Math.max(0, userStats.trend7Days.length - 1)
  );

  const primaryWebsite = websites[0] || null;
  const fullWebLink = primaryWebsite
    ? /^https?:\/\//i.test(primaryWebsite.domain)
      ? primaryWebsite.domain
      : `${window.location.protocol}//${primaryWebsite.domain}`
    : userStats.webLink || `${window.location.origin}/u/your-web`;
  const displayDomain = fullWebLink.replace(/^https?:\/\//, '');
  const uniqueCode = primaryWebsite?.uniqueCode || userStats.uniqueCode;

  const topPercentile = Math.max(
    0.1,
    Number(((userStats.rank / Math.max(userStats.totalRankedUsers, 1)) * 100).toFixed(1))
  );
  const rankProgress = Math.min(
    99,
    Math.max(4, Math.round((1 - (userStats.rank - 1) / Math.max(userStats.totalRankedUsers, 1)) * 100))
  );

  // SVG circular gauge geometry for User Rank Ring
  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - rankProgress / 100);

  // 7-day visit bar math
  const maxDayVisits = Math.max(...userStats.trend7Days.map((d) => d.visits), 1);
  const activeDay = userStats.trend7Days[selectedDayIndex] || userStats.trend7Days[0];

  const handleCopyLink = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(fullWebLink).catch(() => {});
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleShareLink = () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      navigator
        .share({
          title: 'AeroX Web Link',
          url: fullWebLink,
        })
        .catch(() => handleCopyLink());
    } else {
      handleCopyLink();
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Compact Personal Web Link Bar */}
      <section
        aria-label="Personal Web Link"
        className="bg-[#111111] border border-[#292929] rounded-2xl p-4 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#000000] border border-[#292929] flex items-center justify-center shrink-0">
            <Globe className="w-4 h-4 text-[#FFFFFF]" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] text-[#A3A3A3]">
              <span>Personal Web Link</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{uniqueCode}</span>
            </div>
            <p className="font-mono text-sm font-semibold text-[#FFFFFF] truncate mt-0.5">
              {displayDomain}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyLink}
            className="flex-1 sm:flex-none min-h-[42px] px-4 py-2 rounded-xl bg-[#FFFFFF] text-[#000000] hover:bg-[#E5E5E5] active:scale-[0.98] text-xs font-semibold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap shrink-0"
          >
            {copiedLink ? (
              <>
                <Check className="w-3.5 h-3.5 stroke-[2.5px]" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Link</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleShareLink}
            aria-label="Share web link"
            className="min-h-[42px] min-w-[42px] px-3 py-2 rounded-xl bg-[#000000] border border-[#292929] hover:border-[#FFFFFF] text-[#FFFFFF] text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <Share2 className="w-3.5 h-3.5 text-[#A3A3A3]" />
            <span className="hidden sm:inline">Share</span>
          </button>

          {primaryWebsite && (
            <button
              type="button"
              onClick={() => onOpenWebsitePreview(primaryWebsite)}
              aria-label="Open web link details"
              className="min-h-[42px] min-w-[42px] px-3 py-2 rounded-xl bg-[#000000] border border-[#292929] hover:border-[#FFFFFF] text-[#FFFFFF] flex items-center justify-center transition-colors shrink-0"
            >
              <ArrowUpRight className="w-4 h-4 text-[#A3A3A3]" />
            </button>
          )}
        </div>
      </section>

      {/* Unified Single Card: Total Visits + Global User Rank */}
      <section
        aria-label="Total Visits and Global Rank"
        className="bg-[#111111] border border-[#292929] rounded-2xl overflow-hidden"
      >
        {/* Top Row: Total Visits & Global Rank Side-by-Side Inside One Card */}
        <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#292929]">
          {/* Left: Total Visits */}
          <div className="p-6 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs text-[#A3A3A3]">
                <Eye className="w-4 h-4 text-[#FFFFFF]" />
                <span className="font-medium text-[#FFFFFF]">Total Visits</span>
              </div>
              <span className="font-mono text-xs tabular-nums text-[#A3A3A3]">
                +{userStats.visitsToday.toLocaleString()} today
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="font-display text-5xl font-bold tracking-tight tabular-nums text-[#FFFFFF] leading-none">
                {userStats.totalVisits.toLocaleString()}
              </div>
              <p className="text-xs text-[#A3A3A3]">
                Total visits on your personal web link
              </p>
            </div>
          </div>

          {/* Right: Global Rank Among Users */}
          <div className="p-6 flex items-center justify-between gap-4">
            <div className="flex flex-col justify-between h-full gap-4 min-w-0">
              <div className="flex items-center gap-2 text-xs text-[#A3A3A3]">
                <Trophy className="w-4 h-4 text-[#FFFFFF] shrink-0" />
                <span className="font-medium text-[#FFFFFF]">Global Rank</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">Top {topPercentile}%</span>
              </div>

              <div className="space-y-1.5">
                <div className="font-display text-5xl font-bold tracking-tight tabular-nums text-[#FFFFFF] leading-none">
                  #{userStats.rank}
                </div>
                <p className="text-xs text-[#A3A3A3]">
                  Ranked among {userStats.totalRankedUsers.toLocaleString()} users by web visits
                </p>
              </div>
            </div>

            {/* Compact Monochrome User Percentile Ring */}
            <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
              <svg
                viewBox="0 0 92 92"
                className="w-full h-full -rotate-90"
                aria-hidden="true"
              >
                <circle
                  cx="46"
                  cy="46"
                  r={ringRadius}
                  fill="none"
                  stroke="#292929"
                  strokeWidth="5"
                />
                <circle
                  cx="46"
                  cy="46"
                  r={ringRadius}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono text-xs font-bold tabular-nums text-[#FFFFFF]">
                  {rankProgress}%
                </span>
                <span className="text-[9px] text-[#A3A3A3]">users</span>
              </div>
            </div>
          </div>
        </div>

        {/* Middle Section: Interactive 7-Day Visits Pulse */}
        <div className="p-6 border-t border-[#292929] space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#A3A3A3]">
              {activeDay ? `${activeDay.day}, ${activeDay.date}` : 'Last 7 Days'}
            </span>
            <span className="font-mono tabular-nums font-semibold text-[#FFFFFF]">
              {activeDay ? `${activeDay.visits.toLocaleString()} visits` : ''}
            </span>
          </div>

          <div
            className="grid grid-cols-7 gap-2.5 items-end h-20 pt-2"
            role="group"
            aria-label="7-day daily visits"
          >
            {userStats.trend7Days.map((item, idx) => {
              const heightPct = Math.max(
                16,
                Math.round((item.visits / maxDayVisits) * 100)
              );
              const isSelected = idx === selectedDayIndex;

              return (
                <button
                  key={item.day}
                  type="button"
                  onClick={() => setSelectedDayIndex(idx)}
                  onMouseEnter={() => setSelectedDayIndex(idx)}
                  className="group flex flex-col items-center justify-end gap-2 h-full focus:outline-none"
                  aria-label={`${item.day}: ${item.visits} visits`}
                >
                  <div className="w-full flex-1 flex items-end">
                    <div
                      className={`w-full rounded-md transition-all duration-200 ${
                        isSelected
                          ? 'bg-[#FFFFFF]'
                          : 'bg-[#292929] group-hover:bg-[#525252]'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span
                    className={`text-[10px] font-mono transition-colors ${
                      isSelected
                        ? 'text-[#FFFFFF] font-semibold'
                        : 'text-[#A3A3A3]'
                    }`}
                  >
                    {item.day}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Footer: User Ranking Standing Bar */}
        <div className="px-6 py-4 border-t border-[#292929] bg-[#0B0B0B] space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#A3A3A3]">User Leaderboard Standing (by total web visits)</span>
            <span className="font-mono tabular-nums text-[#FFFFFF] font-semibold">
              #{userStats.rank} / {userStats.totalRankedUsers.toLocaleString()} users
            </span>
          </div>
          <div className="w-full h-1.5 bg-[#000000] border border-[#292929] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#FFFFFF] rounded-full"
              style={{ width: `${rankProgress}%` }}
            />
          </div>
        </div>
      </section>
    </div>
  );
};
