import { Check, Download, Globe, RotateCcw, Trash2, User } from 'lucide-react';
import React, { useState } from 'react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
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
      module: 'home',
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
    a.download = `finora-home-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const incomeCategories = categories.filter((c) => c.type === 'income');
  const expenseCategories = categories.filter((c) => c.type === 'expense');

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
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-[#EAEAEA]">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#252323] tracking-tight">
            Settings
          </h2>
          <p className="text-sm text-[#666666]">
            Manage your profile, formatting preferences, and workspace data.
          </p>
        </div>
        <span className="inline-flex items-center self-start sm:self-auto px-3 py-1 rounded-[8px] bg-[#F5F5F5] border border-[#EAEAEA] text-xs font-medium text-[#252323]">
          {moduleLabel}
        </span>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Profile Information */}
        <Card>
          <div className="flex items-center gap-3 pb-4 mb-5 border-b border-[#EAEAEA]">
            <div className="w-9 h-9 rounded-[10px] bg-[#F5F5F5] border border-[#EAEAEA] flex items-center justify-center text-[#252323]">
              <User className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#252323]">
                Profile Information
              </h3>
              <p className="text-xs text-[#666666]">
                Update your account identity and household label.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#252323] mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-white border border-[#EAEAEA] rounded-[10px] focus:outline-none focus:border-[#252323]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#252323] mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                value={profileEmail}
                onChange={(e) => setProfileEmail(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-white border border-[#EAEAEA] rounded-[10px] focus:outline-none focus:border-[#252323]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#252323] mb-1.5">
                Household Name
              </label>
              <input
                type="text"
                value={householdName}
                onChange={(e) => setHouseholdName(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-white border border-[#EAEAEA] rounded-[10px] focus:outline-none focus:border-[#252323]"
              />
            </div>
          </div>
        </Card>

        {/* Preferences */}
        <Card>
          <div className="flex items-center gap-3 pb-4 mb-5 border-b border-[#EAEAEA]">
            <div className="w-9 h-9 rounded-[10px] bg-[#F5F5F5] border border-[#EAEAEA] flex items-center justify-center text-[#252323]">
              <Globe className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#252323]">
                Regional &amp; Formatting Preferences
              </h3>
              <p className="text-xs text-[#666666]">
                Configure currency, date formatting, and time zone defaults.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#252323] mb-1.5">
                Currency
              </label>
              <input
                type="text"
                value="Indian Rupee (₹)"
                disabled
                className="w-full h-10 px-3 text-sm bg-[#F5F5F5] text-[#666666] border border-[#EAEAEA] rounded-[10px]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#252323] mb-1.5">
                Date Format
              </label>
              <select
                value={dateFormat}
                onChange={(e) =>
                  setDateFormat(e.target.value as UserSettings['dateFormat'])
                }
                className="w-full h-10 px-3 text-sm bg-white border border-[#EAEAEA] rounded-[10px] focus:outline-none focus:border-[#252323]"
              >
                <option value="dd MMM yyyy">27 Dec 2026</option>
                <option value="dd/MM/yyyy">27/12/2026</option>
                <option value="yyyy-MM-dd">2026-12-27</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#252323] mb-1.5">
                Theme
              </label>
              <input
                type="text"
                value="Light (Finora Minimal)"
                disabled
                className="w-full h-10 px-3 text-sm bg-[#F5F5F5] text-[#666666] border border-[#EAEAEA] rounded-[10px]"
              />
            </div>
          </div>

          <div className="mt-5 flex items-center gap-3">
            <Button type="submit">
              {saved ? (
                <>
                  <Check className="w-4 h-4" />
                  Saved
                </>
              ) : (
                'Save Preferences'
              )}
            </Button>
          </div>
        </Card>
      </form>

      {/* Default Categories Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <h3 className="text-sm font-semibold text-[#252323] mb-3">
            Income Categories ({incomeCategories.length})
          </h3>
          <div className="flex flex-wrap gap-2">
            {incomeCategories.map((c) => (
              <Badge key={c.id} variant="income">
                {c.name}
              </Badge>
            ))}
          </div>
        </Card>

        <Card>
          <h3 className="text-sm font-semibold text-[#252323] mb-3">
            Expense Categories ({expenseCategories.length})
          </h3>
          <div className="flex flex-wrap gap-2">
            {expenseCategories.map((c) => (
              <Badge key={c.id} variant="neutral">
                {c.name}
              </Badge>
            ))}
          </div>
        </Card>
      </div>

      {/* Data Management */}
      <Card>
        <h3 className="text-base font-semibold text-[#252323] mb-1">
          Data Management
        </h3>
        <p className="text-xs text-[#666666] mb-4">
          Export a backup of your local data, delete all transactions, or reset
          everything to defaults.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <Button variant="outline" onClick={handleExportData}>
            <Download className="w-4 h-4" />
            Export Data (JSON)
          </Button>
          <Button
            variant="outline"
            onClick={() => setDeleteTxOpen(true)}
            disabled={transactions.length === 0}
          >
            <Trash2 className="w-4 h-4 text-[#C93B3B]" />
            Delete All Transactions
          </Button>
          <Button variant="danger" onClick={() => setResetOpen(true)}>
            <RotateCcw className="w-4 h-4" />
            Clear All Local Data
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              setClearConfirmText('');
              setClearError(null);
              setClearModuleOpen(true);
            }}
          >
            <Trash2 className="w-4 h-4" />
            Clear {moduleLabel} Data
          </Button>
        </div>

        {clearSuccess && (
          <div className="mt-4 p-3 rounded-[10px] bg-[#F5F5F5] border border-[#252323]/20 text-xs text-[#252323]">
            {clearSuccess}
          </div>
        )}
      </Card>

      <ConfirmDialog
        isOpen={deleteTxOpen}
        onClose={() => setDeleteTxOpen(false)}
        onConfirm={deleteAllTransactions}
        title="Delete All Transactions"
        message="This will permanently delete all income and expense transactions while keeping your custom categories and profile settings."
        confirmLabel="Delete Transactions"
      />

      <ConfirmDialog
        isOpen={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={resetDemoData}
        title="Clear All Local Data"
        message="This will permanently delete all locally stored transactions and restore default categories and settings."
        confirmLabel="Clear Everything"
      />

      <Modal
        isOpen={clearModuleOpen}
        onClose={() => {
          if (!isClearingModule) {
            setClearModuleOpen(false);
            setClearConfirmText('');
            setClearError(null);
          }
        }}
        title={`Clear ${moduleLabel} Data?`}
      >
        <div className="space-y-4">
          <p className="text-sm text-[#555555] leading-relaxed">
            All {moduleLabel} transactions and categories will be permanently
            deleted. This action cannot be undone.
          </p>

          <div>
            <label className="block text-xs font-medium text-[#252323] mb-1.5">
              Type <strong className="text-[#252323]">{requiredClearPhrase}</strong>{' '}
              to confirm
            </label>
            <input
              type="text"
              value={clearConfirmText}
              onChange={(e) => setClearConfirmText(e.target.value)}
              placeholder={requiredClearPhrase}
              disabled={isClearingModule}
              className="w-full h-10 px-3 text-sm bg-white border border-[#EAEAEA] rounded-[10px] focus:outline-none focus:border-[#C93B3B]"
            />
          </div>

          {clearError && (
            <div className="p-3 rounded-[10px] bg-red-50 border border-red-200 text-xs text-red-700">
              {clearError}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => {
                setClearModuleOpen(false);
                setClearConfirmText('');
                setClearError(null);
              }}
              disabled={isClearingModule}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={handleClearModuleData}
              disabled={
                clearConfirmText !== requiredClearPhrase || isClearingModule
              }
            >
              {isClearingModule ? 'Clearing...' : 'Clear Data'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
