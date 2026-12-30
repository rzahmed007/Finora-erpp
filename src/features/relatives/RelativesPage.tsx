import { ChevronRight, Plus, Search, Trash2, Users } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { AddRelativeModal } from '../../components/relatives/AddRelativeModal';
import { RelativeTransactionModal } from '../../components/relatives/RelativeTransactionModal';
import { useRelatives } from '../../hooks/useRelatives';
import { formatCurrency } from '../../utils/format';

export const RelativesPage: React.FC = () => {
  const navigate = useNavigate();
  const { relativeSummaries, overviewSummary, isLoading, deleteRelative } =
    useRelatives();

  const [search, setSearch] = useState('');
  const [addRelativeOpen, setAddRelativeOpen] = useState(false);
  const [addTxOpen, setAddTxOpen] = useState(false);
  const [deletingRelativeId, setDeletingRelativeId] = useState<string | null>(
    null
  );
  const [toast, setToast] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return relativeSummaries;
    return relativeSummaries.filter((s) =>
      s.relative.name.toLowerCase().includes(q)
    );
  }, [relativeSummaries, search]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#252323] tracking-tight">
            Relatives
          </h2>
          <p className="text-sm text-[#666666]">
            Track money given, received, repaid, and pending balances.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button variant="outline" onClick={() => setAddRelativeOpen(true)}>
            <Plus className="w-4 h-4" />
            Add Relative
          </Button>
          <Button onClick={() => setAddTxOpen(true)}>
            <Plus className="w-4 h-4" />
            Add Transaction
          </Button>
        </div>
      </div>

      {/* Overview Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card padding="sm">
          <p className="text-xs text-[#666666]">Total Received</p>
          <p className="text-lg font-bold text-[#16A34A] mt-1">
            {formatCurrency(overviewSummary.totalReceived)}
          </p>
        </Card>
        <Card padding="sm">
          <p className="text-xs text-[#666666]">Total Given</p>
          <p className="text-lg font-bold text-[#252323] mt-1">
            {formatCurrency(overviewSummary.totalGiven)}
          </p>
        </Card>
        <Card padding="sm">
          <p className="text-xs text-[#666666]">Total Pending (Owed to You)</p>
          <p className="text-lg font-bold text-[#C93B3B] mt-1">
            {formatCurrency(overviewSummary.totalOutstanding)}
          </p>
        </Card>
      </div>

      {/* Relatives List */}
      <Card padding="none">
        <div className="p-4 border-b border-[#EBEBEB] flex items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#666666] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search relatives..."
              className="w-full h-9 pl-9 pr-3 text-sm bg-white border border-[#EBEBEB] rounded-lg focus:outline-none focus:border-[#252323]"
            />
          </div>
          <span className="text-xs text-[#666666]">
            {filtered.length} {filtered.length === 1 ? 'person' : 'people'}
          </span>
        </div>

        {isLoading ? (
          <div className="p-8 text-center text-sm text-[#666666]">
            Loading relatives...
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Users className="w-6 h-6 text-[#666666]" />}
            title="No relatives found"
            description="Add a relative to start tracking money given, received, and pending."
            action={
              <Button onClick={() => setAddRelativeOpen(true)}>
                <Plus className="w-4 h-4" />
                Add Relative
              </Button>
            }
          />
        ) : (
          <div className="divide-y divide-[#EBEBEB]">
            {filtered.map((item) => (
              <button
                key={item.relative.id}
                type="button"
                onClick={() => navigate(`/relatives/${item.relative.id}`)}
                className="w-full px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAFAFA] transition-colors text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-[#252323] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                    {item.relative.name
                      .split(' ')
                      .filter(Boolean)
                      .map((n) => n[0])
                      .join('')
                      .toUpperCase()
                      .slice(0, 2)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#252323] truncate">
                      {item.relative.name}
                    </p>
                    <p className="text-xs text-[#888888]">
                      {item.transactionCount}{' '}
                      {item.transactionCount === 1
                        ? 'transaction'
                        : 'transactions'}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:flex sm:items-center gap-4 sm:gap-6 text-xs">
                  <div>
                    <span className="text-[#888888] block">Received</span>
                    <span className="font-semibold text-[#16A34A]">
                      {formatCurrency(item.totalReceived)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#888888] block">Given</span>
                    <span className="font-semibold text-[#252323]">
                      {formatCurrency(item.totalGiven)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#888888] block">Repaid</span>
                    <span className="font-semibold text-[#252323]">
                      {formatCurrency(item.totalRepaid)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#888888] block">Pending</span>
                    <span
                      className={`font-semibold ${
                        item.pendingAmount > 0
                          ? 'text-[#C93B3B]'
                          : 'text-[#666666]'
                      }`}
                    >
                      {formatCurrency(item.pendingAmount)}
                    </span>
                  </div>
                  <div className="hidden md:block">
                    <span className="text-[#888888] block">Balance</span>
                    <span className="font-semibold text-[#252323]">
                      {formatCurrency(item.overallBalance)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeletingRelativeId(item.relative.id);
                    }}
                    className="p-1.5 text-[#666666] hover:text-[#C93B3B] hover:bg-[#FDF2F2] rounded-[8px] shrink-0"
                    aria-label={`Delete ${item.relative.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <ChevronRight className="w-4 h-4 text-[#888888] hidden sm:block shrink-0" />
                </div>
              </button>
            ))}
          </div>
        )}
      </Card>

      <AddRelativeModal
        isOpen={addRelativeOpen}
        onClose={() => setAddRelativeOpen(false)}
      />
      <RelativeTransactionModal
        isOpen={addTxOpen}
        onClose={() => setAddTxOpen(false)}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingRelativeId)}
        onClose={() => setDeletingRelativeId(null)}
        onConfirm={async () => {
          if (!deletingRelativeId) return;
          try {
            await deleteRelative(deletingRelativeId);
            setToast({
              type: 'success',
              message: 'Relative deleted successfully.',
            });
          } catch (err) {
            setToast({
              type: 'error',
              message:
                err instanceof Error
                  ? err.message
                  : 'Failed to delete relative.',
            });
          } finally {
            setDeletingRelativeId(null);
            setTimeout(() => setToast(null), 3500);
          }
        }}
        title="Delete Relative?"
        message="Are you sure you want to delete this relative? This action cannot be undone."
        confirmLabel="Delete"
      />

      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-[10px] text-sm font-medium shadow-lg border ${
            toast.type === 'success'
              ? 'bg-[#252323] text-white border-[#252323]'
              : 'bg-[#FDF2F2] text-[#C93B3B] border-[#C93B3B]/30'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
};
