import React from 'react';
import { ArrowUpRight, Lock, Layers, Check } from 'lucide-react';
import { WebCategory } from '../types';
import { ThemeVisual } from './ThemeVisual';

interface HomeViewProps {
  categories: WebCategory[];
  notifiedCategoryIds: string[];
  onExploreCategory: (category: WebCategory) => void;
  onToggleNotify: (categoryId: string, categoryName: string) => void;
  onGoToMyWebs: () => void;
  ownedWebsiteCount: number;
}

export const HomeView: React.FC<HomeViewProps> = ({
  categories,
  notifiedCategoryIds,
  onExploreCategory,
  onToggleNotify,
  onGoToMyWebs,
  ownedWebsiteCount,
}) => {
  return (
    <div className="space-y-8">
      {/* Editorial Intro Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#292929]">
        <div className="space-y-2 max-w-xl">
          <div className="flex items-center gap-2 text-xs text-[#A3A3A3]">
            <span>Telegram Mini App</span>
            <span aria-hidden="true">·</span>
            <span>Esports Web Infrastructure</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{ownedWebsiteCount} Active Deployments</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#FFFFFF] [text-wrap:balance]">
            Web Categories & Theme Collections
          </h1>
          <p className="text-sm text-[#A3A3A3] leading-relaxed">
            Select a gaming category to inspect monochrome themes, preview layouts, or deploy directly to your purchased AeroX domains.
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToMyWebs}
          className="h-11 px-4 rounded-xl bg-[#111111] border border-[#292929] hover:border-[#FFFFFF] text-xs font-medium text-[#FFFFFF] flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 self-start sm:self-end"
        >
          <Layers className="w-4 h-4 text-[#A3A3A3]" />
          <span>View Purchased Webs ({ownedWebsiteCount})</span>
        </button>
      </section>

      {/* Categories Grid */}
      <section aria-label="Available Website Categories">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {categories.map((category) => {
            const isAvailable = category.status === 'Available';
            const isNotified = notifiedCategoryIds.includes(category.id);

            return (
              <article
                key={category.id}
                className="group bg-[#111111] border border-[#292929] hover:border-[#525252] rounded-2xl overflow-hidden flex flex-col justify-between transition-colors"
              >
                <div>
                  {/* Banner Image */}
                  <div className="relative h-48 w-full overflow-hidden border-b border-[#292929]">
                    <ThemeVisual
                      imageUrl={category.bannerUrl}
                      alt={category.name}
                      className="w-full h-full"
                    />
                    <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs text-[#FFFFFF]">
                      <div className="flex items-center gap-2 font-medium">
                        <span>{category.status}</span>
                        <span aria-hidden="true" className="text-[#A3A3A3]">·</span>
                        <span className="font-mono tabular-nums text-[#E5E5E5]">
                          {isAvailable ? `${category.themeCount} Themes` : 'In Development'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-5 space-y-2.5">
                    <h2 className="font-display text-xl font-bold tracking-tight text-[#FFFFFF]">
                      {category.name}
                    </h2>
                    <p className="text-sm text-[#A3A3A3] leading-relaxed">
                      {category.description}
                    </p>
                  </div>
                </div>

                {/* Card Footer CTA */}
                <div className="px-5 pb-5 pt-2">
                  {isAvailable ? (
                    <button
                      type="button"
                      onClick={() => onExploreCategory(category)}
                      className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[#FFFFFF] text-[#000000] hover:bg-[#E5E5E5] active:scale-[0.99] font-semibold text-xs flex items-center justify-center gap-2 transition-all whitespace-nowrap shrink-0"
                    >
                      <span>Explore {category.themeCount} Themes</span>
                      <ArrowUpRight className="w-4 h-4 stroke-[2.25px]" />
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onExploreCategory(category)}
                        className="flex-1 min-h-[44px] py-2.5 px-4 rounded-xl bg-[#000000] border border-[#292929] hover:border-[#FFFFFF] text-[#FFFFFF] font-medium text-xs flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                      >
                        <Lock className="w-3.5 h-3.5 text-[#A3A3A3]" />
                        <span>Explore</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleNotify(category.id, category.name)}
                        className={`min-h-[44px] py-2.5 px-3.5 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                          isNotified
                            ? 'bg-[#FFFFFF] text-[#000000] border-[#FFFFFF]'
                            : 'bg-[#111111] text-[#A3A3A3] border-[#292929] hover:text-[#FFFFFF]'
                        }`}
                      >
                        {isNotified && <Check className="w-3.5 h-3.5 stroke-[2.5px]" />}
                        <span>{isNotified ? 'Notified' : 'Notify Me'}</span>
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
