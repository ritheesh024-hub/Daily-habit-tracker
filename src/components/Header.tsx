import React from 'react';
import { UserProfile, ConnectionStatus } from '../types';
import { formatHeaderFullDate } from '../lib/dateUtils';
import { ConnectionStatusIndicator } from './ConnectionStatusIndicator';
import { PWAInstallButton } from './PWAInstallButton';
import { DailyHabitsMark } from './DailyHabitsLogo';
import { MAIN_NAV_ITEMS, MainNavTab } from './BottomNav';

interface HeaderProps {
  user: UserProfile | null;
  currentDate: string;
  activeTab: MainNavTab;
  onSelectTab: (tab: MainNavTab) => void;
  onOpenProfile: () => void;
  isSyncing?: boolean;
  connectionStatus?: ConnectionStatus;
  pendingCount?: number;
  onSyncNow?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  user,
  currentDate,
  activeTab,
  onSelectTab,
  onOpenProfile,
  isSyncing = false,
  connectionStatus = 'online',
  pendingCount = 0,
  onSyncNow,
}) => {
  return (
    <header
      id="app-header"
      className="sticky top-0 z-40 w-full bg-white/90 dark:bg-zinc-950/90 backdrop-blur-xl border-b border-zinc-200/80 dark:border-zinc-800/80 py-2.5 px-3.5 sm:px-6 transition-colors"
    >
      <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
        {/* Left: Logo, Project Name & Date */}
        <button
          type="button"
          onClick={() => onSelectTab('overview')}
          className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer hover:opacity-90 transition-opacity"
        >
          <div id="app-logo" className="shrink-0">
            <DailyHabitsMark className="w-8 h-8" id="header-logo-mark" />
          </div>

          <div className="min-w-0">
            <h1
              id="app-title"
              className="text-sm sm:text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-100 leading-tight"
            >
              Daily Habits
            </h1>
            <p
              id="header-date"
              className="text-[11px] text-zinc-500 dark:text-zinc-400 font-medium leading-tight truncate"
            >
              {formatHeaderFullDate(currentDate)}
            </p>
          </div>
        </button>

        {/* Center: Desktop 4-Section Navigation */}
        <nav
          aria-label="Desktop Navigation"
          className="hidden md:flex items-center gap-1 bg-zinc-100/80 dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800 rounded-xl p-1"
        >
          {MAIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                id={`desktop-nav-tab-${item.id}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50 shadow-xs'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isActive ? 'text-emerald-600 dark:text-emerald-400' : ''
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right: Status Indicator, PWA Install & Profile Avatar */}
        <div className="flex items-center gap-2 shrink-0">
          <ConnectionStatusIndicator
            status={isSyncing ? 'syncing' : connectionStatus}
            pendingCount={pendingCount}
            onSyncNow={onSyncNow}
          />

          <PWAInstallButton className="hidden lg:inline-flex" />

          <button
            id="user-profile-btn"
            type="button"
            onClick={onOpenProfile}
            aria-label="Open Profile and Settings"
            title="Open Profile and Settings"
            className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-full hover:opacity-90 active:scale-95 transition-all cursor-pointer"
          >
            {user?.photoURL ? (
              <img
                id="user-avatar"
                src={user.photoURL}
                alt={user.displayName ? `${user.displayName}'s Profile photo` : 'User profile avatar'}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full border border-zinc-300/80 dark:border-zinc-700 object-cover"
              />
            ) : (
              <div
                id="user-avatar-fallback"
                aria-hidden="true"
                className="w-8 h-8 rounded-full bg-zinc-900 dark:bg-zinc-800 text-white flex items-center justify-center text-xs font-semibold border border-zinc-700"
              >
                {((user?.displayName || user?.email || 'U')[0] || 'U').toUpperCase()}
              </div>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
