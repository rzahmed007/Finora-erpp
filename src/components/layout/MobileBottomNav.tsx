import {
  ArrowLeftRight,
  BarChart3,
  LayoutDashboard,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import React from 'react';
import { NavLink } from 'react-router-dom';
import { cn } from '../../utils/cn';

const MOBILE_NAV_ITEMS = [
  { label: 'Overview', to: '/', icon: LayoutDashboard },
  { label: 'Income', to: '/income', icon: TrendingUp },
  { label: 'Expenses', to: '/expenses', icon: TrendingDown },
  { label: 'Reports', to: '/reports', icon: BarChart3 },
  { label: 'History', to: '/transactions', icon: ArrowLeftRight },
];

export const MobileBottomNav: React.FC = () => {
  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 h-16 bg-white border-t border-[#E5E7E5] flex items-center justify-around px-1 lg:hidden"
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
                'flex flex-col items-center justify-center gap-1 px-2.5 py-1.5 rounded-[10px] text-[11px] font-medium transition-colors min-w-[56px]',
                isActive
                  ? 'text-[#1B4720] bg-[#F2F7F3]'
                  : 'text-[#777777] hover:text-[#111111]'
              )
            }
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span className="truncate">{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
};
