import React from 'react';
import { CheckCircle2, Globe } from 'lucide-react';
import { PurchasedWebsite } from '../types';

interface AdminDashboardViewProps {
  websites: PurchasedWebsite[];
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  websites,
}) => {
  const activeWebsites = websites.filter((w) => w.status === 'Active');

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      {/* Active Subscriptions Count Card */}
      <section
        aria-label="Active Subscriptions Count"
        className="bg-[#111111] border border-[#292929] rounded-2xl p-5 sm:p-6"
      >
        <span className="text-xs text-[#888888] block">
          Active Subscriptions
        </span>
        <div className="flex items-baseline gap-2.5 mt-1.5">
          <span className="font-display text-4xl sm:text-5xl font-bold tabular-nums tracking-tight text-[#FFFFFF] leading-none">
            {activeWebsites.length}
          </span>
          <span className="text-xs text-[#888888]">
            live websites running
          </span>
        </div>
      </section>

      {/* Active Subscriptions List */}
      <section aria-label="Active Subscriptions List" className="space-y-3">
        {activeWebsites.length === 0 ? (
          <div className="bg-[#111111] border border-[#292929] rounded-2xl p-8 text-center space-y-2">
            <Globe className="w-5 h-5 text-[#888888] mx-auto" />
            <p className="text-xs text-[#888888]">
              No active subscriptions right now.
            </p>
          </div>
        ) : (
          <div className="bg-[#111111] border border-[#292929] rounded-2xl divide-y divide-[#292929] overflow-hidden">
            {activeWebsites.map((site) => (
              <div
                key={site.id}
                className="p-4 sm:px-5 flex items-center justify-between gap-4"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <h2 className="font-display text-sm sm:text-base font-semibold text-[#FFFFFF] truncate">
                      {site.name}
                    </h2>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#FFFFFF] shrink-0">
                      <CheckCircle2 className="w-3 h-3 text-[#FFFFFF]" />
                      <span>Active</span>
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#888888]">
                    <span>{site.categoryName}</span>
                    {site.ownerUsername && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-[#E5E5E5]">
                          {site.ownerUsername}
                        </span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="font-mono truncate">{site.domain}</span>
                  </div>
                </div>

                <div className="text-right shrink-0 space-y-0.5">
                  <span className="text-[11px] text-[#888888] block">
                    Valid Until
                  </span>
                  <span className="text-xs font-mono tabular-nums text-[#FFFFFF] block">
                    {site.expiresAt}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
