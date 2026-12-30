import { format } from 'date-fns';
import { Bell, Lock, Menu } from 'lucide-react';
import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useHomeFinance } from '../../hooks/useHomeFinance';

interface HeaderProps {
  onMenuClick: () => void;
}

const ROUTE_TITLES: Record<string, { title: string; breadcrumb: string }> = {
  '/': { title: 'Overview', breadcrumb: 'Home Finance / Overview' },
  '/income': { title: 'Home Income', breadcrumb: 'Home Finance / Income' },
  '/expenses': {
    title: 'Home Expenses',
    breadcrumb: 'Home Finance / Expenses',
  },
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
    title: 'Relative Money',
    breadcrumb: 'Home Finance / Relative Money',
  },
  '/profile': {
    title: 'My Profile',
    breadcrumb: 'Home Finance / My Profile',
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
  const dynamicBreadcrumb = meta.breadcrumb.replace('Home Finance', moduleLabel);

  const todayFormatted = format(new Date(), 'EEE, dd MMM yyyy');
  const initials = settings.profileName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#EAEAEA] px-4 sm:px-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onMenuClick}
          className="p-2 -ml-2 text-[#252323] hover:bg-[#F5F5F5] rounded-[10px] lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-semibold text-[#252323] truncate">
            {meta.title}
          </h1>
          <p className="text-xs text-[#666666] hidden sm:block truncate">
            {dynamicBreadcrumb}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-4 shrink-0">
        {/* Module Switcher */}
        <div className="inline-flex items-center p-0.5 bg-[#F5F5F5] border border-[#EAEAEA] rounded-[10px]">
          <button
            type="button"
            onClick={() => setActiveModule('home')}
            className={`px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-medium rounded-[8px] transition-colors ${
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
            className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-medium rounded-[8px] transition-colors ${
              !hasPersonalAccess
                ? 'text-[#D6D6D6] cursor-not-allowed'
                : activeModule === 'personal'
                ? 'bg-[#252323] text-white'
                : 'text-[#666666] hover:text-[#252323]'
            }`}
          >
            {!hasPersonalAccess && <Lock className="w-3 h-3" />}
            Personal
          </button>
        </div>
        <span className="hidden md:inline-block text-xs font-medium text-[#666666] bg-[#F5F5F5] px-3 py-1.5 rounded-[10px] border border-[#EAEAEA]">
          {todayFormatted}
        </span>

        <button
          type="button"
          className="relative p-2 text-[#252323] hover:bg-[#F5F5F5] rounded-[10px] border border-transparent hover:border-[#EAEAEA] transition-colors"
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
