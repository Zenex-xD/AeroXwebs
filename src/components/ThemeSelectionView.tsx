import React from 'react';
import {
  CheckCircle2,
  Eye,
  Check,
  Lock,
  Globe,
  ChevronDown,
  ArrowLeft,
} from 'lucide-react';
import { WebCategory, WebTheme, PurchasedWebsite } from '../types';
import { ThemeVisual } from './ThemeVisual';

interface ThemeSelectionViewProps {
  category: WebCategory;
  themes: WebTheme[];
  userWebsites: PurchasedWebsite[];
  selectedWebsiteId: string | null;
  activeThemeId: string;
  isAdmin: boolean;
  onSelectWebsiteId: (id: string) => void;
  onApplyTheme: (websiteId: string | null, theme: WebTheme) => void;
  onPreviewTheme: (theme: WebTheme) => void;
  onBack: () => void;
  onActivateNewWeb: () => void;
}

export const ThemeSelectionView: React.FC<ThemeSelectionViewProps> = ({
  category,
  themes,
  userWebsites,
  selectedWebsiteId,
  activeThemeId,
  isAdmin,
  onSelectWebsiteId,
  onApplyTheme,
  onPreviewTheme,
  onBack,
  onActivateNewWeb,
}) => {
  // Filter themes strictly belonging to this category
  const categoryThemes = themes.filter((t) => t.categoryId === category.id);

  // Filter user's purchased websites belonging to this category
  const categoryWebsites = userWebsites.filter((w) => w.categoryId === category.id);

  const activeWebsite =
    categoryWebsites.find((w) => w.id === selectedWebsiteId) ||
    categoryWebsites[0] ||
    null;

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Target Website Selector */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#292929]">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs text-[#A3A3A3]">
            <button
              type="button"
              onClick={onBack}
              className="hover:text-[#FFFFFF] inline-flex items-center gap-1 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
            <span aria-hidden="true">·</span>
            <span>{category.name}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{categoryThemes.length} Themes</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#FFFFFF]">
            {activeWebsite ? `Customize ${activeWebsite.name}` : `${category.name} Collection`}
          </h1>
          <p className="text-sm text-[#A3A3A3] max-w-2xl">
            {category.description}
          </p>
        </div>

        {/* Target Website Selector if user owns multiple websites in this category */}
        {category.status === 'Available' && (
          <div className="w-full lg:w-72 shrink-0">
            {categoryWebsites.length > 0 ? (
              <div className="space-y-1.5">
                <label
                  htmlFor="target-website-select"
                  className="block text-xs text-[#A3A3A3]"
                >
                  Target Purchased Website
                </label>
                <div className="relative">
                  <select
                    id="target-website-select"
                    value={activeWebsite?.id || ''}
                    onChange={(e) => onSelectWebsiteId(e.target.value)}
                    className="w-full min-h-[44px] pl-3.5 pr-9 py-2 bg-[#111111] border border-[#292929] hover:border-[#FFFFFF] focus:border-[#FFFFFF] focus:outline-none rounded-xl text-xs font-medium text-[#FFFFFF] appearance-none transition-colors"
                  >
                    {categoryWebsites.map((site) => (
                      <option key={site.id} value={site.id} className="bg-[#111111] text-[#FFFFFF]">
                        {site.name} ({site.uniqueCode})
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#A3A3A3] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
            ) : isAdmin ? (
              <button
                type="button"
                onClick={onActivateNewWeb}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#FFFFFF] text-[#000000] font-semibold text-xs flex items-center justify-center gap-2"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Activate Website to Apply Themes</span>
              </button>
            ) : null}
          </div>
        )}
      </div>

      {/* Active Website Context Summary Strip */}
      {activeWebsite && (
        <div className="bg-[#111111] border border-[#292929] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-[#A3A3A3]">
            <span className="text-[#FFFFFF] font-semibold">{activeWebsite.name}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">ID: {activeWebsite.uniqueCode}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-[#E5E5E5]">{activeWebsite.domain}</span>
          </div>
          <div className="flex items-center gap-2 text-[#A3A3A3]">
            <span>Applied Theme:</span>
            <span className="text-[#FFFFFF] font-semibold">
              {themes.find((t) => t.id === activeWebsite.appliedThemeId)?.name || 'Obsidian Phantom'}
            </span>
          </div>
        </div>
      )}

      {/* Themes Grid or Coming Soon Notice */}
      {categoryThemes.length === 0 ? (
        <div className="bg-[#111111] border border-[#292929] rounded-2xl p-10 text-center max-w-lg mx-auto my-6 space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#000000] border border-[#292929] flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5 text-[#FFFFFF]" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-display text-xl font-bold text-[#FFFFFF]">
              {category.name} — Coming Soon
            </h2>
            <p className="text-sm text-[#A3A3A3]">
              Our engineering team is finalizing monochrome templates for {category.name}. Return to Home to explore the 5 Free Fire Web themes available now.
            </p>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#FFFFFF] text-[#000000] hover:bg-[#E5E5E5] font-semibold text-xs inline-flex items-center justify-center transition-colors"
          >
            Return to Categories
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {categoryThemes.map((theme, idx) => {
            const currentThemeId = activeWebsite?.appliedThemeId || activeThemeId;
            const isApplied = currentThemeId === theme.id;

            return (
              <article
                key={theme.id}
                className={`group bg-[#111111] rounded-2xl overflow-hidden flex flex-col justify-between transition-colors border ${
                  isApplied
                    ? 'border-[#FFFFFF]'
                    : 'border-[#292929] hover:border-[#525252]'
                }`}
              >
                <div>
                  {/* Theme Preview Banner */}
                  <div className="relative h-48 w-full overflow-hidden border-b border-[#292929]">
                    <ThemeVisual
                      imageUrl={theme.previewImageUrl}
                      svgPattern={theme.svgPattern}
                      alt={theme.name}
                      className="w-full h-full"
                    />

                    {/* Top-Left Index & Layout Metadata */}
                    <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5 text-[#E5E5E5]">
                        <span className="font-mono tabular-nums">0{idx + 1}.</span>
                        <span>{theme.layoutStyle}</span>
                      </div>

                      {isApplied && (
                        <div className="inline-flex items-center gap-1 text-[#FFFFFF] font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#FFFFFF]" />
                          <span>Active</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Theme Details */}
                  <div className="p-5 space-y-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <h2 className="font-display text-lg font-bold text-[#FFFFFF] tracking-tight">
                        {theme.name}
                      </h2>
                      <span className="text-xs font-mono tabular-nums text-[#A3A3A3]">
                        v{theme.version}
                      </span>
                    </div>

                    <p className="text-xs text-[#A3A3A3] leading-relaxed">
                      {theme.tagline}
                    </p>

                    {/* Unboxed Feature List */}
                    <div className="pt-2 border-t border-[#292929] flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[#A3A3A3]">
                      {theme.features.map((feat, fIdx) => (
                        <React.Fragment key={feat}>
                          <span>{feat}</span>
                          {fIdx < theme.features.length - 1 && (
                            <span aria-hidden="true">·</span>
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Action Buttons: Preview & Apply Theme */}
                <div className="p-5 pt-2 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onPreviewTheme(theme)}
                    className="min-h-[44px] py-2.5 px-3 rounded-xl bg-[#000000] border border-[#292929] hover:border-[#FFFFFF] text-[#FFFFFF] font-medium text-xs flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#A3A3A3]" />
                    <span>Preview</span>
                  </button>

                  {isApplied ? (
                    <button
                      type="button"
                      disabled
                      className="min-h-[44px] py-2.5 px-3 rounded-xl bg-[#1A1A1A] border border-[#FFFFFF] text-[#FFFFFF] font-semibold text-xs flex items-center justify-center gap-1.5 cursor-default whitespace-nowrap shrink-0"
                    >
                      <Check className="w-3.5 h-3.5 stroke-[2.5px]" />
                      <span>Applied</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onApplyTheme(activeWebsite?.id || null, theme)}
                      className="min-h-[44px] py-2.5 px-3 rounded-xl bg-[#FFFFFF] text-[#000000] hover:bg-[#E5E5E5] active:scale-[0.98] font-semibold text-xs flex items-center justify-center gap-1.5 transition-all whitespace-nowrap shrink-0"
                    >
                      <span>Apply Theme</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
