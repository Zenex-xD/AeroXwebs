import React, { useState } from 'react';
import { X, Check, Globe, Eye, Layers } from 'lucide-react';
import { WebTheme, PurchasedWebsite, WebCategory, ManagedUser } from '../types';
import { ThemeVisual } from './ThemeVisual';

interface ThemePreviewModalProps {
  theme: WebTheme | null;
  activeWebsite: PurchasedWebsite | null;
  onClose: () => void;
  onApply: (theme: WebTheme) => void;
}

export const ThemePreviewModal: React.FC<ThemePreviewModalProps> = ({
  theme,
  activeWebsite,
  onClose,
  onApply,
}) => {
  if (!theme) return null;

  const isAlreadyApplied = activeWebsite?.appliedThemeId === theme.id;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="theme-preview-title"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="w-full max-w-xl bg-[#111111] border-t sm:border border-[#292929] rounded-t-3xl sm:rounded-2xl overflow-hidden shadow-2xl">
        {/* Top Bar */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#292929]">
          <div className="flex items-center gap-2 text-xs text-[#A3A3A3]">
            <Eye className="w-3.5 h-3.5 text-[#FFFFFF]" />
            <span>Theme Layout Specification</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">v{theme.version}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-[#000000] border border-[#292929] hover:border-[#FFFFFF] flex items-center justify-center text-[#A3A3A3] hover:text-[#FFFFFF] transition-colors"
            aria-label="Close Preview"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Visual Artwork */}
        <div className="h-56 w-full border-b border-[#292929]">
          <ThemeVisual
            imageUrl={theme.previewImageUrl}
            svgPattern={theme.svgPattern}
            alt={theme.name}
            className="w-full h-full"
          />
        </div>

        {/* Specifications */}
        <div className="p-5 space-y-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2
                id="theme-preview-title"
                className="font-display text-xl font-bold text-[#FFFFFF]"
              >
                {theme.name}
              </h2>
              <span className="text-xs text-[#A3A3A3]">{theme.layoutStyle}</span>
            </div>
            <p className="text-sm text-[#A3A3A3] mt-1 leading-relaxed">
              {theme.tagline}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-[#000000] border border-[#292929] space-y-2">
            <span className="text-xs font-semibold text-[#FFFFFF] block">
              Included Control Modules
            </span>
            <ul className="space-y-1.5 text-xs text-[#A3A3A3]">
              {theme.features.map((feat) => (
                <li key={feat} className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-[#FFFFFF] shrink-0" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[44px] py-2.5 px-4 rounded-xl bg-[#000000] border border-[#292929] hover:border-[#FFFFFF] text-xs font-medium text-[#FFFFFF] transition-colors"
            >
              Close
            </button>

            {activeWebsite && (
              <button
                type="button"
                disabled={isAlreadyApplied}
                onClick={() => {
                  onApply(theme);
                  onClose();
                }}
                className={`flex-1 min-h-[44px] py-2.5 px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  isAlreadyApplied
                    ? 'bg-[#1A1A1A] border border-[#FFFFFF] text-[#FFFFFF] cursor-default'
                    : 'bg-[#FFFFFF] text-[#000000] hover:bg-[#E5E5E5]'
                }`}
              >
                {isAlreadyApplied ? (
                  <>
                    <Check className="w-3.5 h-3.5 stroke-[2.5px]" />
                    <span>Currently Active</span>
                  </>
                ) : (
                  <span>Apply to {activeWebsite.name}</span>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

interface WebsiteLinkDrawerProps {
  website: PurchasedWebsite | null;
  themeName: string;
  onClose: () => void;
  onManageThemes: (website: PurchasedWebsite) => void;
}

export const WebsiteLinkDrawer: React.FC<WebsiteLinkDrawerProps> = ({
  website,
  themeName,
  onClose,
  onManageThemes,
}) => {
  const [copied, setCopied] = useState(false);

  if (!website) return null;

  const fullUrl = /^https?:\/\//i.test(website.domain)
    ? website.domain
    : `${window.location.protocol}//${website.domain}`;

  const handleCopyUrl = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(fullUrl).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="w-full max-w-md bg-[#111111] border-t sm:border border-[#292929] rounded-t-3xl sm:rounded-2xl p-5 space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-[#A3A3A3]">
            <Globe className="w-3.5 h-3.5 text-[#FFFFFF]" />
            <span>Deployment Endpoint</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{website.uniqueCode}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-[#000000] border border-[#292929] flex items-center justify-center text-[#A3A3A3] hover:text-[#FFFFFF]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-1.5">
          <h3 className="font-display text-xl font-bold text-[#FFFFFF]">
            {website.name}
          </h3>
          <p className="text-xs text-[#A3A3A3]">
            This website is configured via the AeroX Webs control panel with the{' '}
            <strong className="text-[#FFFFFF]">{themeName}</strong> theme.
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-[#000000] border border-[#292929] space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#A3A3A3] shrink-0">Live URL</span>
            <a
              href={fullUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-[#FFFFFF] underline decoration-[#525252] hover:decoration-[#FFFFFF] truncate"
            >
              {fullUrl}
            </a>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#A3A3A3]">Active Theme</span>
            <span className="font-semibold text-[#FFFFFF]">{themeName}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#A3A3A3]">Status</span>
            <span className="text-[#FFFFFF]">{website.status}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleCopyUrl}
            className="min-h-[44px] py-2.5 px-3 rounded-xl bg-[#000000] border border-[#292929] hover:border-[#FFFFFF] text-[#FFFFFF] font-medium text-xs flex items-center justify-center gap-1.5"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Copied URL</span>
              </>
            ) : (
              <span>Copy Website Link</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onManageThemes(website);
            }}
            className="min-h-[44px] py-2.5 px-3 rounded-xl bg-[#FFFFFF] text-[#000000] hover:bg-[#E5E5E5] font-semibold text-xs flex items-center justify-center gap-1.5"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Change Theme</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface ActivateWebsiteModalProps {
  isOpen: boolean;
  categories: WebCategory[];
  themes: WebTheme[];
  users?: ManagedUser[];
  onClose: () => void;
  onCreateWebsite: (
    name: string,
    domainPrefix: string,
    themeId: string,
    categoryId: string,
    ownerId?: string
  ) => void;
}

export const ActivateWebsiteModal: React.FC<ActivateWebsiteModalProps> = ({
  isOpen,
  categories,
  themes,
  users = [],
  onClose,
  onCreateWebsite,
}) => {
  const [name, setName] = useState('');
  const [domainPrefix, setDomainPrefix] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState(
    categories[0]?.id || 'cat-free-fire'
  );
  const categoryThemes = themes.filter((t) => t.categoryId === selectedCategoryId);
  const [selectedThemeId, setSelectedThemeId] = useState(
    themes[0]?.id || 'theme-ff-obsidian'
  );
  const [selectedOwnerId, setSelectedOwnerId] = useState(users[0]?.id || '');

  if (!isOpen) return null;

  const effectiveThemeId = categoryThemes.some((t) => t.id === selectedThemeId)
    ? selectedThemeId
    : categoryThemes[0]?.id || themes[0]?.id || 'theme-ff-obsidian';
  const effectiveOwnerId =
    users.some((u) => u.id === selectedOwnerId)
      ? selectedOwnerId
      : users[0]?.id || '';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim() || 'AeroX New Web';
    const cleanPrefix =
      domainPrefix
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '') || 'aerox-web';
    onCreateWebsite(
      cleanName,
      cleanPrefix,
      effectiveThemeId,
      selectedCategoryId,
      effectiveOwnerId || undefined
    );
    setName('');
    setDomainPrefix('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md bg-[#111111] border-t sm:border border-[#292929] rounded-t-3xl sm:rounded-2xl p-5 space-y-4"
      >
        <div className="flex items-center justify-between pb-3 border-b border-[#292929]">
          <h3 className="font-display text-lg font-bold text-[#FFFFFF]">
            Deploy New Website
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-[#000000] border border-[#292929] flex items-center justify-center text-[#A3A3A3] hover:text-[#FFFFFF]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="block text-[#888888] mb-1.5">Collection Category</label>
            <select
              value={selectedCategoryId}
              onChange={(e) => {
                const nextCat = e.target.value;
                setSelectedCategoryId(nextCat);
                const firstTheme = themes.find((t) => t.categoryId === nextCat);
                if (firstTheme) setSelectedThemeId(firstTheme.id);
              }}
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#000000] border border-[#292929] focus:border-[#FFFFFF] focus:outline-none text-[#FFFFFF]"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id} className="bg-[#111111]">
                  {cat.name} (₹{cat.monthlyPrice}/mo)
                </option>
              ))}
            </select>
          </div>

          {users.length > 0 && (
            <div>
              <label className="block text-[#888888] mb-1.5">Assign to User</label>
              <select
                value={effectiveOwnerId}
                onChange={(e) => setSelectedOwnerId(e.target.value)}
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#000000] border border-[#292929] focus:border-[#FFFFFF] focus:outline-none text-[#FFFFFF]"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id} className="bg-[#111111]">
                    {u.displayName} ({u.username})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-[#888888] mb-1.5">Website Name</label>
            <input
              type="text"
              required
              placeholder="e.g. Zenith Store / Arena"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#000000] border border-[#292929] focus:border-[#FFFFFF] focus:outline-none text-[#FFFFFF] placeholder:text-[#525252]"
            />
          </div>

          <div>
            <label className="block text-[#888888] mb-1.5">
              Unique URL Path ({window.location.host}/u/...)
            </label>
            <input
              type="text"
              required
              placeholder="e.g. zenith_store"
              value={domainPrefix}
              onChange={(e) => setDomainPrefix(e.target.value)}
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#000000] border border-[#292929] focus:border-[#FFFFFF] focus:outline-none font-mono text-[#FFFFFF] placeholder:text-[#525252]"
            />
          </div>

          <div>
            <label className="block text-[#888888] mb-1.5">Initial Theme</label>
            <select
              value={effectiveThemeId}
              onChange={(e) => setSelectedThemeId(e.target.value)}
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#000000] border border-[#292929] focus:border-[#FFFFFF] focus:outline-none text-[#FFFFFF]"
            >
              {categoryThemes.map((t) => (
                <option key={t.id} value={t.id} className="bg-[#111111]">
                  {t.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[44px] rounded-xl bg-[#000000] border border-[#292929] text-xs font-medium text-[#FFFFFF]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex-1 min-h-[44px] rounded-xl bg-[#FFFFFF] text-[#000000] hover:bg-[#E5E5E5] text-xs font-semibold"
          >
            Deploy Website
          </button>
        </div>
      </form>
    </div>
  );
};
