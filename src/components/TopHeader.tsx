import React from 'react';
import { ArrowLeft, Plus } from 'lucide-react';
import { TabType } from '../types';
import { AeroXLogo } from './AeroXLogo';

interface TopHeaderProps {
  activeTab: TabType;
  subViewTitle?: string;
  onBack?: () => void;
  onSelectTab: (tab: TabType) => void;
  onPrimaryAction?: () => void;
  primaryActionLabel?: string;
  showPrimaryAction?: boolean;
  isAdmin?: boolean;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  activeTab,
  subViewTitle,
  onBack,
  onSelectTab,
  onPrimaryAction,
  primaryActionLabel = 'New Web',
  showPrimaryAction = false,
  isAdmin = false,
}) => {
  const navLinks: { id: TabType; label: string }[] = isAdmin
    ? [
        { id: 'home', label: 'Dashboard' },
        { id: 'my-webs', label: 'My Webs' },
        { id: 'stats', label: 'Users' },
        { id: 'profile', label: 'Profile' },
      ]
    : [
        { id: 'home', label: 'Home' },
        { id: 'my-webs', label: 'My Webs' },
        { id: 'stats', label: 'Stats' },
        { id: 'profile', label: 'Profile' },
      ];

  // If on Home page and not in a subview, render minimal header with AEROX logo on top-left and nothing on top-right.
  if (activeTab === 'home' && !subViewTitle) {
    return (
      <header className="sticky top-0 z-30 h-16 sm:h-20 bg-[#000000]/95 backdrop-blur-md border-b border-[#292929]">
        <div className="max-w-6xl mx-auto h-full flex items-center justify-between px-2 sm:px-6">
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="flex items-center shrink-0 min-h-[44px] -ml-1.5"
          >
            <AeroXLogo />
          </button>
          <div aria-hidden="true" />
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-30 h-16 sm:h-20 bg-[#000000]/95 backdrop-blur-md border-b border-[#292929]">
      <div className="max-w-6xl mx-auto h-full flex items-center justify-between gap-8 px-2 sm:px-6">
        {/* Zone 1: Brand Logo or Back Button in Sub-View */}
        {onBack && subViewTitle ? (
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-2.5 text-left min-h-[44px] pr-3 text-[#FFFFFF] hover:text-[#888888] transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span className="font-display text-base font-semibold tracking-tight truncate max-w-[220px] sm:max-w-xs">
              {subViewTitle}
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="min-h-[44px] flex items-center shrink-0 -ml-1.5"
          >
            <AeroXLogo />
          </button>
        )}

        {/* Zone 2: Desktop Single-Line Navigation Links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
          {navLinks.map((link) => {
            const isActive = activeTab === link.id && !subViewTitle;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => onSelectTab(link.id)}
                className={`min-h-[44px] flex items-center whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                  isActive
                    ? 'text-[#FFFFFF] border-[#FFFFFF]'
                    : 'text-[#888888] border-transparent hover:text-[#FFFFFF]'
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Admin-Only Primary Contextual Action */}
        <div className="flex items-center shrink-0">
          {showPrimaryAction && onPrimaryAction && (
            <button
              type="button"
              onClick={onPrimaryAction}
              className="h-9 px-3.5 bg-[#FFFFFF] text-[#000000] hover:bg-[#E5E5E5] active:scale-[0.98] text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5px]" />
              <span>{primaryActionLabel}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

