import {
  ArrowLeftRight,
  BarChart3,
  FolderKanban,
  Home,
  Settings,
} from 'lucide-react';
import React from 'react';
import { NavLink } from 'react-router-dom';
import { cn } from '../../utils/cn';

const MOBILE_NAV_ITEMS = [
  { label: 'Home', to: '/', icon: Home },
  { label: 'Transactions', to: '/transactions', icon: ArrowLeftRight },
  { label: 'Reports', to: '/reports', icon: BarChart3 },
  { label: 'Categories', to: '/categories', icon: FolderKanban },
  { label: 'Settings', to: '/settings', icon: Settings },
];

export const MobileBottomNav: React.FC = () => {
  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#EAEAEA] flex items-center justify-around px-1.5 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] lg:hidden"
      aria-label="Mobile bottom navigation"
    >
      {MOBILE_NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              cn(
                'flex flex-col items-center justify-center gap-0.5 px-2 py-1.5 rounded-[10px] text-[11px] font-medium transition-all min-w-[58px] min-h-[48px]',
                isActive
                  ? 'text-[#252323] bg-[#F5F5F5] font-semibold'
                  : 'text-[#666666] hover:text-[#252323] active:scale-95'
              )
            }
          >
            <Icon className="w-[18px] h-[18px] shrink-0" />
            <span className="truncate">{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
};
