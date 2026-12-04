import React, { useState } from 'react';
import {
  Globe,
  Plus,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
} from 'lucide-react';
import { PurchasedWebsite, WebTheme } from '../types';

interface MyWebsViewProps {
  websites: PurchasedWebsite[];
  themes: WebTheme[];
  isAdmin: boolean;
  onExploreWebs: () => void;
  onOpenNewWebModal: () => void;
}

export const MyWebsView: React.FC<MyWebsViewProps> = ({
  websites,
  themes,
  isAdmin,
  onExploreWebs,
  onOpenNewWebModal,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const getThemeName = (themeId: string) => {
    return themes.find((t) => t.id === themeId)?.name || 'Obsidian Phantom';
  };

  const handleCopyCode = (code: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    setCopiedId(code);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Empty State when user has no websites */}
      {websites.length === 0 ? (
        <div className="bg-[#111111] border border-[#292929] rounded-2xl p-8 sm:p-12 text-center max-w-lg mx-auto my-6 space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-[#000000] border border-[#292929] flex items-center justify-center mx-auto">
            <Globe className="w-6 h-6 text-[#FFFFFF]" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-display text-xl font-bold text-[#FFFFFF]">
              No websites yet
            </h2>
            <p className="text-sm text-[#A3A3A3]">
              Explore available webs to get started
            </p>
          </div>
          <div className="pt-1 flex items-center justify-center gap-2.5">
            {isAdmin ? (
              <button
                type="button"
                onClick={onOpenNewWebModal}
                className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl bg-[#FFFFFF] text-[#000000] hover:bg-[#E5E5E5] font-semibold text-xs flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Deploy First Website</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onExploreWebs}
                className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl bg-[#FFFFFF] text-[#000000] hover:bg-[#E5E5E5] font-semibold text-xs flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Explore Webs</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        /* Website Cards Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {websites.map((site) => {
            const isActive = site.status === 'Active';
            const appliedThemeName = getThemeName(site.appliedThemeId);
            const liveHref = /^https?:\/\//i.test(site.domain)
              ? site.domain
              : `${window.location.protocol}//${site.domain}`;

            return (
              <article
                key={site.id}
                className="bg-[#111111] border border-[#292929] hover:border-[#525252] rounded-2xl p-5 flex flex-col justify-between gap-5 transition-colors"
              >
                <div className="space-y-4">
                  {/* Top Metadata Line (Zero-Pill Unboxed Discipline) */}
                  <div className="flex items-center justify-between gap-2 text-xs text-[#A3A3A3]">
                    <div className="flex items-center gap-2 truncate">
                      <span>{site.categoryName}</span>
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={() => handleCopyCode(site.uniqueCode)}
                        className="inline-flex items-center gap-1 font-mono tabular-nums text-[#E5E5E5] hover:text-[#FFFFFF] transition-colors"
                        title="Copy unique website ID"
                      >
                        <span>ID: {site.uniqueCode}</span>
                        {copiedId === site.uniqueCode ? (
                          <Check className="w-3 h-3 text-[#FFFFFF]" />
                        ) : (
                          <Copy className="w-3 h-3 text-[#A3A3A3]" />
                        )}
                      </button>
                    </div>

                    {/* Status with Explicit Icon + Text */}
                    <div
                      className={`inline-flex items-center gap-1.5 font-medium shrink-0 ${
                        isActive ? 'text-[#FFFFFF]' : 'text-[#A3A3A3]'
                      }`}
                    >
                      {isActive ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#FFFFFF]" />
                      ) : (
                        <AlertCircle className="w-3.5 h-3.5 text-[#A3A3A3]" />
                      )}
                      <span>{site.status}</span>
                    </div>
                  </div>

                  {/* Website Name & Domain */}
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#FFFFFF] tracking-tight">
                      {site.name}
                    </h2>
                    <a
                      href={liveHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-mono text-[#A3A3A3] hover:text-[#FFFFFF] underline decoration-[#292929] hover:decoration-[#FFFFFF] mt-0.5 block truncate transition-colors"
                    >
                      {liveHref}
                    </a>
                  </div>

                  {/* Applied Theme & Validity Hairline Row */}
                  <div className="pt-3 border-t border-[#292929] grid grid-cols-2 gap-4 text-xs">
                    <div>
                      <span className="text-[#A3A3A3] block">Current Applied Theme</span>
                      <span className="text-[#FFFFFF] font-semibold mt-0.5 block truncate">
                        {appliedThemeName}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#A3A3A3] block">
                        {isActive ? 'Valid Until' : 'Expired On'}
                      </span>
                      <span className="text-[#FFFFFF] font-mono tabular-nums mt-0.5 block">
                        {site.expiresAt}
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}

          {/* Admin-Only: Add New Website Card */}
          {isAdmin && (
            <button
              type="button"
              onClick={onOpenNewWebModal}
              className="min-h-[200px] bg-[#0A0A0A] border border-dashed border-[#292929] hover:border-[#FFFFFF] rounded-2xl p-6 flex flex-col items-center justify-center text-center gap-3 transition-colors group"
            >
              <div className="w-11 h-11 rounded-xl bg-[#111111] border border-[#292929] group-hover:border-[#FFFFFF] flex items-center justify-center transition-colors">
                <Plus className="w-5 h-5 text-[#FFFFFF]" />
              </div>
              <div className="space-y-1">
                <span className="font-display text-base font-semibold text-[#FFFFFF] block">
                  Activate New Gaming Web
                </span>
                <span className="text-xs text-[#A3A3A3] block max-w-xs">
                  Deploy another Free Fire tournament or guild website to your Telegram account.
                </span>
              </div>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
