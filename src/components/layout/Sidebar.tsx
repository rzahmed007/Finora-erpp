import {
  ArrowLeftRight,
  BarChart3,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Settings,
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

const MAIN_NAV_ITEMS = [
  { label: 'Overview', to: '/', icon: LayoutDashboard },
  { label: 'Transactions', to: '/transactions', icon: ArrowLeftRight },
  { label: 'Relatives', to: '/relatives', icon: Users },
  // { label: 'Home Users', to: '/home-users', icon: Users },
  { label: 'Categories', to: '/categories', icon: FolderKanban },
  { label: 'Reports', to: '/reports', icon: BarChart3 },
  { label: 'Account', to: '/profile', icon: User },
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
          className="fixed inset-0 z-40 bg-[#252323]/30 backdrop-blur-[1px] lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={cn(
          'fixed top-0 left-0 z-50 h-screen w-60 bg-white border-r border-[#EBEBEB] flex flex-col transition-transform duration-200 ease-out lg:translate-x-0',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* Brand */}
        <div className="h-14 px-4 flex items-center justify-between border-b border-[#EBEBEB]">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#252323] flex items-center justify-center text-white font-bold text-xs">
              F
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-sm font-bold tracking-tight text-[#252323]">
                FINORA
              </span>
              <span className="text-[11px] font-medium text-[#888888]">
                {isHome ? 'Home' : 'Personal'}
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-[#666666] hover:text-[#252323] rounded-lg lg:hidden"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Main Navigation (Top) */}
        <nav className="flex-1 px-3 py-3 space-y-0.5 overflow-y-auto">
          {MAIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors',
                    isActive
                      ? 'bg-[#252323] text-white'
                      : 'text-[#666666] hover:bg-[#F5F5F5] hover:text-[#252323]'
                  )
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Bottom Group: Settings & Logout */}
        <div className="px-3 py-3 border-t border-[#EBEBEB] space-y-0.5">
          <NavLink
            to="/settings"
            onClick={onClose}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors',
                isActive
                  ? 'bg-[#252323] text-white'
                  : 'text-[#666666] hover:bg-[#F5F5F5] hover:text-[#252323]'
              )
            }
          >
            <Settings className="w-4 h-4 shrink-0" />
            <span>Settings</span>
          </NavLink>

          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/login', { replace: true });
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium text-[#C93B3B] hover:bg-[#FDF2F2] transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
};
