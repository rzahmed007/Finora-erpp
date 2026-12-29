import {
  ArrowLeftRight,
  BarChart3,
  FolderKanban,
  Home,
  LayoutDashboard,
  LogOut,
  Settings,
  TrendingDown,
  TrendingUp,
  User,
  X,
} from 'lucide-react';
import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useHomeFinance } from '../../hooks/useHomeFinance';
import { cn } from '../../utils/cn';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const NAV_ITEMS = [
  { label: 'Overview', to: '/', icon: LayoutDashboard },
  { label: 'Income', to: '/income', icon: TrendingUp },
  { label: 'Expenses', to: '/expenses', icon: TrendingDown },
  { label: 'Categories', to: '/categories', icon: FolderKanban },
  { label: 'Reports', to: '/reports', icon: BarChart3 },
  { label: 'Transactions', to: '/transactions', icon: ArrowLeftRight },
  { label: 'My Profile', to: '/profile', icon: User },
  { label: 'Settings', to: '/settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const { activeModule } = useHomeFinance();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const isHome = activeModule === 'home';

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#111111]/40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={cn(
          'fixed top-0 left-0 z-50 h-screen w-64 bg-white border-r border-[#E5E7E5] flex flex-col transition-transform duration-200 ease-out lg:translate-x-0',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* Brand */}
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#E5E7E5]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[10px] bg-[#1B4720] flex items-center justify-center text-white font-bold text-sm">
              F
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-[#111111] block leading-none">
                FINORA
              </span>
              <span className="text-[11px] font-medium text-[#777777] mt-0.5 block">
                Financial Suite
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-[#777777] hover:text-[#111111] rounded-[10px] lg:hidden"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Active Module Indicator */}
        <div className="px-4 pt-4 pb-2">
          <div className="px-3 py-2 rounded-[10px] bg-[#F7F8F7] border border-[#E5E7E5] flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-[8px] bg-[#1B4720]/10 text-[#1B4720] flex items-center justify-center">
              {isHome ? (
                <Home className="w-3.5 h-3.5" />
              ) : (
                <User className="w-3.5 h-3.5" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#111111] truncate">
                {isHome ? 'Home Finance' : 'Personal Finance'}
              </p>
              <p className="text-[11px] text-[#777777] truncate">
                {isHome ? 'Module 01 • Active' : 'Module 02 • Active'}
              </p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 px-3 py-2.5 rounded-[10px] text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-[#1B4720] text-white'
                      : 'text-[#333333] hover:bg-[#F7F8F7] hover:text-[#111111]'
                  )
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-3 border-t border-[#E5E7E5] space-y-2">
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/login', { replace: true });
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[10px] text-xs font-medium text-[#D14343] hover:bg-[#FDF2F2] transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
          <p className="px-3 text-[11px] text-[#A0A0A0]">
            FINORA v2.0 • {isHome ? 'Home' : 'Personal'}
          </p>
        </div>
      </aside>
    </>
  );
};
