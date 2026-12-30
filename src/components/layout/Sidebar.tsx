import {
  ArrowLeftRight,
  BarChart3,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Settings,
  TrendingDown,
  TrendingUp,
  User,
  Users,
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
  { label: 'Relative Money', to: '/relatives', icon: Users, homeOnly: true },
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
          className="fixed inset-0 z-40 bg-[#252323]/40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={cn(
          'fixed top-0 left-0 z-50 h-screen w-64 bg-white/80 backdrop-blur-2xl border-r border-[#EAEAEA]/80 shadow-[0_8px_32px_rgba(37,35,35,0.06)] flex flex-col transition-transform duration-200 ease-out lg:translate-x-0 lg:top-3 lg:left-3 lg:h-[calc(100vh-1.5rem)] lg:rounded-[18px] lg:border lg:border-[#EAEAEA]/80 lg:shadow-[0_12px_36px_rgba(37,35,35,0.07),inset_0_1px_0_rgba(255,255,255,0.9)]',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* Brand */}
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#EAEAEA]/70">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[10px] bg-[#252323] flex items-center justify-center text-white font-bold text-sm">
              F
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-[#252323] block leading-none">
                FINORA
              </span>
              <span className="text-[11px] font-medium text-[#666666] mt-0.5 block">
                Financial Suite
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-[#666666] hover:text-[#252323] rounded-[10px] lg:hidden"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
          {NAV_ITEMS.filter((item) => !item.homeOnly || isHome).map((item) => {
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
                      ? 'bg-[#252323] text-white shadow-[0_2px_8px_rgba(37,35,35,0.18)]'
                      : 'text-[#252323]/80 hover:bg-[#252323]/[0.05] hover:text-[#252323]'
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
        <div className="p-3 border-t border-[#EAEAEA]/70 space-y-2">
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/login', { replace: true });
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[10px] text-xs font-medium text-[#C93B3B] hover:bg-[#FDF2F2] transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
          <p className="px-3 text-[11px] text-[#666666]">
            FINORA v2.0 • {isHome ? 'Home' : 'Personal'}
          </p>
        </div>
      </aside>
    </>
  );
};
