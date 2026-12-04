import React from 'react';
import { Home, Globe, BarChart3, User, LayoutDashboard, Users } from 'lucide-react';
import { TabType } from '../types';

interface BottomNavProps {
  activeTab: TabType;
  onSelectTab: (tab: TabType) => void;
  websiteCount: number;
  isAdmin?: boolean;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
  websiteCount,
  isAdmin = false,
}) => {
  const navItems: {
    id: TabType;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = isAdmin
    ? [
        { id: 'home', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'my-webs', label: 'My Webs', icon: Globe },
        { id: 'stats', label: 'Users', icon: Users },
        { id: 'profile', label: 'Profile', icon: User },
      ]
    : [
        { id: 'home', label: 'Home', icon: Home },
        { id: 'my-webs', label: 'My Webs', icon: Globe },
        { id: 'stats', label: 'Stats', icon: BarChart3 },
        { id: 'profile', label: 'Profile', icon: User },
      ];

  return (
    <nav
      aria-label="Bottom Navigation"
      className="fixed bottom-0 left-0 right-0 z-40 bg-[#000000]/95 backdrop-blur-md border-t border-[#292929]"
    >
      <div className="max-w-6xl mx-auto px-2 sm:px-6">
        <div className="grid grid-cols-4 items-center h-16">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`group relative flex flex-col items-center justify-center min-h-[48px] py-1.5 rounded-xl transition-colors ${
                  isActive
                    ? 'text-[#FFFFFF]'
                    : 'text-[#888888] hover:text-[#FFFFFF]'
                }`}
              >
                {isActive && (
                  <span className="absolute top-0 w-8 h-[2px] bg-[#FFFFFF] rounded-full" />
                )}
                <div className="relative flex items-center justify-center">
                  <Icon
                    className={`w-5 h-5 transition-transform duration-150 ${
                      isActive ? 'scale-105 stroke-[2.25px]' : 'stroke-[1.75px]'
                    }`}
                  />
                  {item.id === 'my-webs' && websiteCount > 0 && (
                    <span className="ml-1 text-[10px] font-mono tabular-nums text-[#888888]">
                      {websiteCount}
                    </span>
                  )}
                </div>
                <span
                  className={`text-[11px] tracking-tight mt-1 whitespace-nowrap shrink-0 ${
                    isActive ? 'font-semibold text-[#FFFFFF]' : 'font-normal text-[#888888]'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};
