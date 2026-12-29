import { ArrowRight, Home, Lock, LogOut, RefreshCw, ShieldAlert, User } from 'lucide-react';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { useAuth } from '../../hooks/useAuth';
import { useHomeFinance } from '../../hooks/useHomeFinance';
import type { ModuleType } from '../../types/finance';

export const ModuleSelectionPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const {
    setActiveModule,
    hasPersonalAccess,
    moduleAccessLoading,
    refreshModuleAccess,
  } = useHomeFinance();
  const [requestSent, setRequestSent] = useState(false);

  const handleSelectModule = (module: ModuleType) => {
    if (module === 'personal' && !hasPersonalAccess) {
      return;
    }
    setActiveModule(module);
    navigate('/', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#F5F5F5] flex flex-col justify-center items-center p-4 sm:p-6">
      <div className="w-full max-w-3xl">
        {/* Top bar */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-[10px] bg-[#252323] text-white font-bold text-base flex items-center justify-center">
              F
            </div>
            <span className="text-lg font-bold text-[#252323] tracking-tight">
              FINORA
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-[#666666] hidden sm:inline">
              Signed in as <strong className="text-[#252323]">{user?.fullName}</strong>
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
          <h1 className="text-2xl sm:text-3xl font-bold text-[#252323] tracking-tight">
            Welcome to Finora
          </h1>
          <p className="mt-2 text-sm text-[#666666]">
            Choose how you want to manage your finances. Both modules are
            completely independent.
          </p>
        </div>

        {/* Module Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card 1 — Home Finance */}
          <Card
            padding="lg"
            className="flex flex-col justify-between hover:border-[#252323]/40 transition-colors"
          >
            <div>
              <div className="w-12 h-12 rounded-[12px] bg-[#F5F5F5] text-[#252323] flex items-center justify-center mb-4">
                <Home className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-bold text-[#252323]">Home Finance</h2>
              <p className="mt-2 text-sm text-[#666666] leading-relaxed">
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
            className={`flex flex-col justify-between transition-colors ${
              hasPersonalAccess
                ? 'hover:border-[#252323]/40'
                : 'opacity-90 border-[#EAEAEA]'
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <div
                  className={`w-12 h-12 rounded-[12px] flex items-center justify-center ${
                    hasPersonalAccess
                      ? 'bg-[#F5F5F5] text-[#252323]'
                      : 'bg-[#F3F4F6] text-[#6B7280]'
                  }`}
                >
                  {hasPersonalAccess ? (
                    <User className="w-6 h-6" />
                  ) : (
                    <Lock className="w-6 h-6" />
                  )}
                </div>
                {!hasPersonalAccess && !moduleAccessLoading && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-amber-50 text-amber-700 border border-amber-200">
                    <ShieldAlert className="w-3 h-3" />
                    Locked
                  </span>
                )}
              </div>
              <h2 className="text-lg font-bold text-[#252323]">
                Personal Finance
              </h2>
              <p className="mt-2 text-sm text-[#666666] leading-relaxed">
                {hasPersonalAccess
                  ? 'Manage your personal income, spending and financial activities.'
                  : 'Personal Finance access requires administrator approval.'}
              </p>
              {!hasPersonalAccess && requestSent && (
                <p className="mt-2 text-xs text-[#252323] bg-[#F5F5F5] p-2.5 rounded-[8px]">
                  Access request noted. Please contact your administrator with
                  your registered mobile number ({user?.mobileNumber || user?.id})
                  to enable Personal Finance.
                </p>
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-[#EFEFEF]">
              {hasPersonalAccess ? (
                <Button
                  className="w-full justify-between"
                  onClick={() => handleSelectModule('personal')}
                >
                  <span>Open Personal Finance</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              ) : (
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => setRequestSent(true)}
                    disabled={moduleAccessLoading}
                  >
                    Request Access
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => refreshModuleAccess()}
                    disabled={moduleAccessLoading}
                    title="Refresh permissions"
                  >
                    <RefreshCw
                      className={`w-4 h-4 ${
                        moduleAccessLoading ? 'animate-spin' : ''
                      }`}
                    />
                  </Button>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
