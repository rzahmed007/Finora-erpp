import { ArrowRight, Home, LogOut, User } from 'lucide-react';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { useAuth } from '../../hooks/useAuth';
import { useHomeFinance } from '../../hooks/useHomeFinance';
import type { ModuleType } from '../../types/finance';

export const ModuleSelectionPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { setActiveModule } = useHomeFinance();

  const handleSelectModule = (module: ModuleType) => {
    setActiveModule(module);
    navigate('/', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#F7F8F7] flex flex-col justify-center items-center p-4 sm:p-6">
      <div className="w-full max-w-3xl">
        {/* Top bar */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-[10px] bg-[#1B4720] text-white font-bold text-base flex items-center justify-center">
              F
            </div>
            <span className="text-lg font-bold text-[#111111] tracking-tight">
              FINORA
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-[#777777] hidden sm:inline">
              Signed in as <strong className="text-[#111111]">{user?.fullName}</strong>
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                logout();
                navigate('/login', { replace: true });
              }}
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </Button>
          </div>
        </div>

        {/* Title */}
        <div className="text-center mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#111111] tracking-tight">
            Welcome to Finora
          </h1>
          <p className="mt-2 text-sm text-[#777777]">
            Choose how you want to manage your finances. Both modules are
            completely independent.
          </p>
        </div>

        {/* Module Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card 1 — Home Finance */}
          <Card
            padding="lg"
            className="flex flex-col justify-between hover:border-[#1B4720]/40 transition-colors"
          >
            <div>
              <div className="w-12 h-12 rounded-[12px] bg-[#F2F7F3] text-[#1B4720] flex items-center justify-center mb-4">
                <Home className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-bold text-[#111111]">Home Finance</h2>
              <p className="mt-2 text-sm text-[#777777] leading-relaxed">
                Manage household income, expenses and financial activities.
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-[#EFEFEF]">
              <Button
                className="w-full justify-between"
                onClick={() => handleSelectModule('home')}
              >
                <span>Open Home Finance</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </Card>

          {/* Card 2 — Personal Finance */}
          <Card
            padding="lg"
            className="flex flex-col justify-between hover:border-[#1B4720]/40 transition-colors"
          >
            <div>
              <div className="w-12 h-12 rounded-[12px] bg-[#F2F7F3] text-[#1B4720] flex items-center justify-center mb-4">
                <User className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-bold text-[#111111]">
                Personal Finance
              </h2>
              <p className="mt-2 text-sm text-[#777777] leading-relaxed">
                Manage your personal income, spending and financial activities.
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-[#EFEFEF]">
              <Button
                className="w-full justify-between"
                onClick={() => handleSelectModule('personal')}
              >
                <span>Open Personal Finance</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
