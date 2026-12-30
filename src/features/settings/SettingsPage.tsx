import { Check, Download, RotateCcw, Trash2 } from 'lucide-react';
import React, { useState } from 'react';
import { Button } from '../../components/common/Button';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { Modal } from '../../components/common/Modal';
import { useHomeFinance } from '../../hooks/useHomeFinance';
import type { UserSettings } from '../../types/finance';

export const SettingsPage: React.FC = () => {
  const {
    settings,
    categories,
    transactions,
    updateSettings,
    deleteAllTransactions,
    clearModuleData,
    resetDemoData,
    activeModule,
  } = useHomeFinance();

  const [activeTab, setActiveTab] = useState<'general' | 'data'>('general');
  const [profileName, setProfileName] = useState(settings.profileName);
  const [profileEmail, setProfileEmail] = useState(settings.profileEmail);
  const [householdName, setHouseholdName] = useState(settings.householdName);
  const [dateFormat, setDateFormat] = useState<UserSettings['dateFormat']>(
    settings.dateFormat
  );
  const [saved, setSaved] = useState(false);
  const [deleteTxOpen, setDeleteTxOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [clearModuleOpen, setClearModuleOpen] = useState(false);
  const [clearConfirmText, setClearConfirmText] = useState('');
  const [isClearingModule, setIsClearingModule] = useState(false);
  const [clearError, setClearError] = useState<string | null>(null);
  const [clearSuccess, setClearSuccess] = useState<string | null>(null);

  const requiredClearPhrase =
    activeModule === 'home' ? 'CLEAR HOME' : 'CLEAR PERSONAL';
  const moduleLabel =
    activeModule === 'home' ? 'Home Finance' : 'Personal Finance';

  const handleClearModuleData = async () => {
    if (clearConfirmText !== requiredClearPhrase || isClearingModule) return;
    setIsClearingModule(true);
    setClearError(null);
    setClearSuccess(null);
    try {
      const res = await clearModuleData(activeModule);
      setClearModuleOpen(false);
      setClearConfirmText('');
      setClearSuccess(
        `${moduleLabel} data cleared (${res.transactions_deleted} transactions, ${res.categories_deleted} categories removed).`
      );
    } catch (err) {
      setClearError(
        err instanceof Error ? err.message : 'Failed to clear module data.'
      );
    } finally {
      setIsClearingModule(false);
    }
  };

  const handleExportData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      module: activeModule,
      settings,
      categories,
      transactions,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `finora-${activeModule}-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      profileName,
      profileEmail,
      householdName,
      dateFormat,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="max-w-3xl space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#252323] tracking-tight">
            Settings
          </h2>
          <p className="text-sm text-[#666666] mt-0.5">
            Manage your workspace preferences and data.
          </p>
        </div>
        <span className="inline-flex items-center self-start sm:self-auto px-3 py-1 rounded-lg bg-[#F5F5F5] text-xs font-medium text-[#252323]">
          {moduleLabel}
        </span>
      </div>

      {/* Feedback */}
      {saved && (
        <div className="px-4 py-2.5 rounded-lg border border-[#252323]/20 bg-[#F5F5F5] text-sm text-[#252323] flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>Settings saved successfully.</span>
        </div>
      )}
      {clearSuccess && (
        <div className="px-4 py-2.5 rounded-lg border border-[#16A34A]/20 bg-[#F0FDF4] text-sm text-[#16A34A] flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{clearSuccess}</span>
        </div>
      )}

      {/* Underline Tabs */}
      <div className="border-b border-[#EBEBEB] flex items-center gap-6">
        <button
          type="button"
          onClick={() => setActiveTab('general')}
          className={`pb-2.5 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'general'
              ? 'border-[#252323] text-[#252323]'
              : 'border-transparent text-[#888888] hover:text-[#252323]'
          }`}
        >
          General
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('data')}
          className={`pb-2.5 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'data'
              ? 'border-[#252323] text-[#252323]'
              : 'border-transparent text-[#888888] hover:text-[#252323]'
          }`}
        >
          Data & Danger Zone
        </button>
      </div>

      {activeTab === 'general' ? (
        <form onSubmit={handleSave} className="divide-y divide-[#EBEBEB]">
          {/* Workspace / Household Name */}
          <div className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
            <div className="sm:col-span-5">
              <label className="block text-sm font-medium text-[#252323]">
                Workspace name
              </label>
              <p className="text-xs text-[#888888] mt-0.5">
                Name of your household or personal ledger
              </p>
            </div>
            <div className="sm:col-span-7">
              <input
                type="text"
                value={householdName}
                onChange={(e) => setHouseholdName(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-white border border-[#EBEBEB] rounded-lg focus:outline-none focus:border-[#252323]"
              />
            </div>
          </div>

          {/* Profile Name */}
          <div className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
            <div className="sm:col-span-5">
              <label className="block text-sm font-medium text-[#252323]">
                Display name
              </label>
              <p className="text-xs text-[#888888] mt-0.5">
                Shown in the dashboard greeting
              </p>
            </div>
            <div className="sm:col-span-7">
              <input
                type="text"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-white border border-[#EBEBEB] rounded-lg focus:outline-none focus:border-[#252323]"
              />
            </div>
          </div>

          {/* Email */}
          <div className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
            <div className="sm:col-span-5">
              <label className="block text-sm font-medium text-[#252323]">
                Email address
              </label>
              <p className="text-xs text-[#888888] mt-0.5">
                Used for reports and account notices
              </p>
            </div>
            <div className="sm:col-span-7">
              <input
                type="email"
                value={profileEmail}
                onChange={(e) => setProfileEmail(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-white border border-[#EBEBEB] rounded-lg focus:outline-none focus:border-[#252323]"
              />
            </div>
          </div>

          {/* Date Format */}
          <div className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
            <div className="sm:col-span-5">
              <label className="block text-sm font-medium text-[#252323]">
                Date format
              </label>
              <p className="text-xs text-[#888888] mt-0.5">
                How dates are displayed across tables
              </p>
            </div>
            <div className="sm:col-span-7">
              <select
                value={dateFormat}
                onChange={(e) =>
                  setDateFormat(e.target.value as UserSettings['dateFormat'])
                }
                className="w-full h-10 px-3 text-sm bg-white border border-[#EBEBEB] rounded-lg focus:outline-none focus:border-[#252323]"
              >
                <option value="DD MMM YYYY">30 Dec 2026 (DD MMM YYYY)</option>
                <option value="DD/MM/YYYY">30/12/2026 (DD/MM/YYYY)</option>
                <option value="YYYY-MM-DD">2026-12-30 (YYYY-MM-DD)</option>
              </select>
            </div>
          </div>

          {/* Save */}
          <div className="pt-5 flex justify-end">
            <Button type="submit">Save changes</Button>
          </div>
        </form>
      ) : (
        <div className="divide-y divide-[#EBEBEB]">
          {/* Export */}
          <div className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-[#252323]">
                Export workspace backup
              </p>
              <p className="text-xs text-[#888888] mt-0.5">
                Download all {transactions.length} transactions and{' '}
                {categories.length} categories as JSON
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportData}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#252323] bg-[#F5F5F5] hover:bg-[#EBEBEB] rounded-lg transition-colors self-start sm:self-center"
            >
              <Download className="w-3.5 h-3.5" />
              Export JSON
            </button>
          </div>

          {/* Reset Demo Data */}
          <div className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-[#252323]">
                Reset demo data
              </p>
              <p className="text-xs text-[#888888] mt-0.5">
                Restore default sample transactions and categories
              </p>
            </div>
            <button
              type="button"
              onClick={() => setResetOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#252323] bg-[#F5F5F5] hover:bg-[#EBEBEB] rounded-lg transition-colors self-start sm:self-center"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset data
            </button>
          </div>

          {/* Delete All Transactions */}
          <div className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-[#C93B3B]">
                Delete all transactions
              </p>
              <p className="text-xs text-[#888888] mt-0.5">
                Permanently remove all transactions in {moduleLabel}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDeleteTxOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#C93B3B] bg-[#FDF2F2] hover:bg-[#FCE4E4] rounded-lg transition-colors self-start sm:self-center"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete all
            </button>
          </div>

          {/* Clear Module Data */}
          <div className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-[#C93B3B]">
                Clear {moduleLabel}
              </p>
              <p className="text-xs text-[#888888] mt-0.5">
                Delete all transactions and categories for {moduleLabel}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setClearError(null);
                setClearConfirmText('');
                setClearModuleOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#C93B3B] bg-[#FDF2F2] hover:bg-[#FCE4E4] rounded-lg transition-colors self-start sm:self-center"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear module
            </button>
          </div>
        </div>
      )}

      {/* Dialogs */}
      <ConfirmDialog
        isOpen={deleteTxOpen}
        onClose={() => setDeleteTxOpen(false)}
        onConfirm={() => {
          deleteAllTransactions();
          setDeleteTxOpen(false);
        }}
        title="Delete All Transactions"
        message={`Are you sure you want to delete all transactions in ${moduleLabel}? This action cannot be undone.`}
      />

      <ConfirmDialog
        isOpen={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={() => {
          resetDemoData();
          setResetOpen(false);
        }}
        title="Reset Demo Data"
        message="This will replace your current data with the default sample dataset. Continue?"
      />

      <Modal
        isOpen={clearModuleOpen}
        onClose={() => setClearModuleOpen(false)}
        title={`Clear ${moduleLabel}`}
        subtitle="This action permanently deletes all transactions and categories in this module."
      >
        <div className="space-y-4">
          <p className="text-xs text-[#666666]">
            Type <span className="font-semibold text-[#252323]">{requiredClearPhrase}</span> to confirm.
          </p>
          <input
            type="text"
            value={clearConfirmText}
            onChange={(e) => setClearConfirmText(e.target.value)}
            placeholder={requiredClearPhrase}
            className="w-full h-10 px-3 text-sm bg-white border border-[#EBEBEB] rounded-lg focus:outline-none focus:border-[#252323]"
          />
          {clearError && (
            <p className="text-xs text-[#C93B3B]">{clearError}</p>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setClearModuleOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={
                clearConfirmText !== requiredClearPhrase || isClearingModule
              }
              onClick={handleClearModuleData}
            >
              {isClearingModule ? 'Clearing...' : 'Confirm Clear'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
