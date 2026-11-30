import React from 'react';
import { LayoutDashboard, CheckSquare, Wallet, User } from 'lucide-react';

export type MainNavTab = 'overview' | 'habits' | 'money' | 'profile';

interface BottomNavProps {
  activeTab: MainNavTab;
  onSelectTab: (tab: MainNavTab) => void;
}

export interface NavItemConfig {
  id: MainNavTab;
  label: string;
  mobileLabel: string;
  icon: React.ElementType;
}

export const MAIN_NAV_ITEMS: NavItemConfig[] = [
  { id: 'overview', label: 'Overview', mobileLabel: 'Overview', icon: LayoutDashboard },
  { id: 'habits', label: 'Daily Habits', mobileLabel: 'Daily Habits', icon: CheckSquare },
  { id: 'money', label: 'Money', mobileLabel: 'Money', icon: Wallet },
  { id: 'profile', label: 'Profile & Settings', mobileLabel: 'Profile', icon: User },
];

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onSelectTab }) => {
  return (
    <nav
      id="main-bottom-navigation"
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-xl border-t border-zinc-200/80 dark:border-zinc-800/80 transition-colors pb-[env(safe-area-inset-bottom,0px)]"
    >
      <div className="max-w-xl mx-auto flex items-center justify-around px-2 py-1.5">
        {MAIN_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              id={`nav-tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-label={item.label}
              onClick={() => onSelectTab(item.id)}
              className={`flex-1 min-w-0 min-h-[48px] py-1 px-1 flex flex-col items-center justify-center rounded-xl transition-colors cursor-pointer select-none active:scale-95 ${
                isActive
                  ? 'text-zinc-900 dark:text-zinc-50 font-semibold'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 font-medium'
              }`}
            >
              <Icon
                className={`w-5 h-5 transition-colors ${
                  isActive ? 'text-emerald-600 dark:text-emerald-400 stroke-[2.25]' : ''
                }`}
              />
              <span
                className={`text-[10px] leading-none mt-1 tracking-tight truncate max-w-full ${
                  isActive
                    ? 'font-semibold text-zinc-900 dark:text-zinc-50'
                    : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                {item.mobileLabel}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
