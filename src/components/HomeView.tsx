import React from 'react';
import { WebCategory } from '../types';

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
  onExploreCategory,
}) => {
  return (
    <div className="space-y-4 max-w-xl mx-auto py-2">
      {/* Intro Section */}
      <div className="space-y-0.5">
        <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#FFFFFF]">
          Explore Webs
        </h1>
        <p className="text-xs sm:text-sm text-[#888888]">
          Choose your website collection.
        </p>
      </div>

      {/* Category Cards */}
      <div className="space-y-2.5">
        {categories.map((category) => {
          const isAvailable = category.status === 'Available';

          if (isAvailable) {
            return (
              <div
                key={category.id}
                onClick={() => onExploreCategory(category)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    onExploreCategory(category);
                  }
                }}
                className="group w-full bg-[#111111] border border-[#292929] hover:border-[#404040] rounded-xl p-3.5 flex items-center justify-between gap-3 cursor-pointer transition-all active:scale-[0.99]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={category.bannerUrl}
                    alt={category.name}
                    className="w-[68px] h-[68px] rounded-lg object-cover border border-[#292929] shrink-0"
                  />
                  <div className="min-w-0 space-y-0.5">
                    <h2 className="font-display text-sm sm:text-base font-semibold text-[#FFFFFF] truncate">
                      {category.name}
                    </h2>
                    <p className="text-xs text-[#888888]">
                      {category.themeCount} Themes · Available
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 text-xs font-semibold text-[#FFFFFF] group-hover:translate-x-0.5 transition-transform shrink-0">
                  <span>Explore</span>
                  <span aria-hidden="true">→</span>
                </div>
              </div>
            );
          } else {
            return (
              <div
                key={category.id}
                className="w-full bg-[#111111] border border-[#292929] rounded-xl p-3.5 flex items-center justify-between gap-3 cursor-default opacity-80"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={category.bannerUrl}
                    alt={category.name}
                    className="w-[68px] h-[68px] rounded-lg object-cover border border-[#292929] shrink-0 grayscale-[0.2]"
                  />
                  <div className="min-w-0 space-y-0.5">
                    <h2 className="font-display text-sm sm:text-base font-semibold text-[#FFFFFF] truncate">
                      {category.name}
                    </h2>
                    <p className="text-xs text-[#888888]">
                      Coming Soon
                    </p>
                  </div>
                </div>
                <div className="text-[11px] text-[#888888] font-medium shrink-0 px-2 py-0.5 rounded bg-[#000000] border border-[#292929]">
                  Coming Soon
                </div>
              </div>
            );
          }
        })}
      </div>
    </div>
  );
};




