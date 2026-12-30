import { Bell, Lock, Menu } from 'lucide-react';
import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useHomeFinance } from '../../hooks/useHomeFinance';

interface HeaderProps {
  onMenuClick: () => void;
}

const ROUTE_TITLES: Record<string, { title: string; breadcrumb: string }> = {
  '/': { title: 'Overview', breadcrumb: 'Home Finance / Overview' },
  '/categories': {
    title: 'Categories',
    breadcrumb: 'Home Finance / Categories',
  },
  '/reports': { title: 'Reports', breadcrumb: 'Home Finance / Reports' },
  '/transactions': {
    title: 'Transactions',
    breadcrumb: 'Home Finance / Transactions',
  },
  '/relatives': {
    title: 'Relatives',
    breadcrumb: 'Home Finance / Relatives',
  },
  '/profile': {
    title: 'Account',
    breadcrumb: 'Home Finance / Account',
  },
  '/settings': { title: 'Settings', breadcrumb: 'Home Finance / Settings' },
};

export const Header: React.FC<HeaderProps> = ({ onMenuClick }) => {
  const location = useLocation();
  const { settings, activeModule, setActiveModule, hasPersonalAccess } =
    useHomeFinance();
  const moduleLabel =
    activeModule === 'home' ? 'Home Finance' : 'Personal Finance';

  const meta = ROUTE_TITLES[location.pathname] ?? {
    title: moduleLabel,
    breadcrumb: moduleLabel,
  };
  const initials = settings.profileName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-sm border-b border-[#EBEBEB] px-4 sm:px-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onMenuClick}
          className="p-2 -ml-2 text-[#252323] hover:bg-[#F5F5F5] rounded-lg lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs text-[#888888] hidden sm:inline truncate">
            {moduleLabel}
          </span>
          <span className="text-xs text-[#CCCCCC] hidden sm:inline">/</span>
          <h1 className="text-sm sm:text-base font-semibold text-[#252323] truncate">
            {meta.title}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Module Switcher */}
        <div className="inline-flex items-center p-0.5 bg-[#F5F5F5] border border-[#EBEBEB] rounded-lg">
          <button
            type="button"
            onClick={() => setActiveModule('home')}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
              activeModule === 'home'
                ? 'bg-[#252323] text-white'
                : 'text-[#666666] hover:text-[#252323]'
            }`}
          >
            Home
          </button>
          <button
            type="button"
            disabled={!hasPersonalAccess}
            onClick={() => hasPersonalAccess && setActiveModule('personal')}
            title={
              hasPersonalAccess
                ? 'Switch to Personal Finance'
                : 'Personal Finance is locked. Contact your administrator to request access.'
            }
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
              !hasPersonalAccess
                ? 'text-[#CCCCCC] cursor-not-allowed'
                : activeModule === 'personal'
                ? 'bg-[#252323] text-white'
                : 'text-[#666666] hover:text-[#252323]'
            }`}
          >
            {!hasPersonalAccess && <Lock className="w-3 h-3" />}
            Personal
          </button>
        </div>

        <button
          type="button"
          className="relative p-2 text-[#666666] hover:text-[#252323] hover:bg-[#F5F5F5] rounded-lg transition-colors"
          aria-label="Notifications"
          title="No new notifications"
        >
          <Bell className="w-4 h-4" />
        </button>

        <Link
          to="/profile"
          className="flex items-center gap-2.5 pl-2 border-l border-[#EAEAEA] hover:opacity-80 transition-opacity"
          title="View My Profile"
        >
          {settings.avatarUrl ? (
            <img
              src={settings.avatarUrl}
              alt={settings.profileName}
              className="w-8 h-8 rounded-[10px] object-cover border border-[#EAEAEA]"
            />
          ) : (
            <div className="w-8 h-8 rounded-[10px] bg-[#252323] text-white text-xs font-semibold flex items-center justify-center">
              {initials || 'HU'}
            </div>
          )}
          <div className="hidden sm:block text-left">
            <p className="text-xs font-semibold text-[#252323] leading-tight">
              {settings.profileName}
            </p>
            <p className="text-[11px] text-[#666666] leading-tight">
              {settings.householdName}
            </p>
          </div>
        </Link>
      </div>
    </header>
  );
};
