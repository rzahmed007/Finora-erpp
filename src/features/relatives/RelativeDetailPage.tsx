import { ArrowLeft, ArrowLeftRight, Plus, Trash2 } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { RelativeTransactionModal } from '../../components/relatives/RelativeTransactionModal';
import { useRelatives } from '../../hooks/useRelatives';
import type { RelativeTransactionType } from '../../types/relatives';
import { formatCurrency, formatDate } from '../../utils/format';

const TYPE_LABELS: Record<RelativeTransactionType, string> = {
  money_received: 'Money Received',
  money_given: 'Money Given',
  repayment_received: 'Repayment Received',
  repayment_made: 'Repayment Made',
};

export const RelativeDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    getRelativeSummary,
    relativeTransactions,
    deleteRelativeTransaction,
    deleteRelative,
  } = useRelatives();

  const [addTxOpen, setAddTxOpen] = useState(false);
  const [confirmDeleteRelative, setConfirmDeleteRelative] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deletingTxId, setDeletingTxId] = useState<string | null>(null);

  const summary = id ? getRelativeSummary(id) : undefined;

  const transactions = useMemo(() => {
    if (!id) return [];
    return relativeTransactions.filter((tx) => tx.relativeId === id);
  }, [relativeTransactions, id]);

  if (!summary) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => navigate('/relatives')}
          className="inline-flex items-center gap-1.5 text-sm text-[#666666] hover:text-[#252323]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Relatives
        </button>
        <Card>
          <p className="text-sm text-[#666666]">Relative not found.</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => navigate('/relatives')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#666666] hover:text-[#252323] mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Relatives
          </button>
          <h2 className="text-xl sm:text-2xl font-bold text-[#252323] tracking-tight">
            {summary.relative.name}
          </h2>
          {summary.relative.phone && (
            <p className="text-xs text-[#666666] mt-0.5">
              {summary.relative.phone}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            onClick={() => setConfirmDeleteRelative(true)}
            className="text-[#C93B3B] border-[#C93B3B]/30 hover:bg-[#FDF2F2]"
          >
            <Trash2 className="w-4 h-4" />
            Delete
          </Button>
          <Button onClick={() => setAddTxOpen(true)}>
            <Plus className="w-4 h-4" />
            Add Transaction
          </Button>
        </div>
      </div>

      {deleteError && (
        <div className="rounded-[10px] border border-[#C93B3B]/30 bg-[#FDF2F2] px-3 py-2 text-xs text-[#C93B3B]">
          {deleteError}
        </div>
      )}

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card padding="sm">
          <p className="text-xs text-[#666666]">Money Received</p>
          <p className="text-lg font-bold text-[#16A34A] mt-1">
            {formatCurrency(summary.totalReceived)}
          </p>
        </Card>
        <Card padding="sm">
          <p className="text-xs text-[#666666]">Money Given</p>
          <p className="text-lg font-bold text-[#252323] mt-1">
            {formatCurrency(summary.totalGiven)}
          </p>
        </Card>
        <Card padding="sm">
          <p className="text-xs text-[#666666]">Total Repaid</p>
          <p className="text-lg font-bold text-[#252323] mt-1">
            {formatCurrency(summary.totalRepaid)}
          </p>
        </Card>
        <Card padding="sm">
          <p className="text-xs text-[#666666]">Pending Amount</p>
          <p
            className={`text-lg font-bold mt-1 ${
              summary.pendingAmount > 0 ? 'text-[#C93B3B]' : 'text-[#16A34A]'
            }`}
          >
            {formatCurrency(summary.pendingAmount)}
          </p>
        </Card>
      </div>

      {/* Transaction History */}
      <Card padding="none">
        <div className="px-4 py-3.5 border-b border-[#EBEBEB] flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[#252323]">
            Transaction History
          </h3>
          <span className="text-xs text-[#666666]">
            {transactions.length}{' '}
            {transactions.length === 1 ? 'record' : 'records'}
          </span>
        </div>

        {transactions.length === 0 ? (
          <EmptyState
            icon={<ArrowLeftRight className="w-6 h-6 text-[#666666]" />}
            title="No transactions yet"
            description={`Record your first transaction with ${summary.relative.name}.`}
            action={
              <Button onClick={() => setAddTxOpen(true)}>
                <Plus className="w-4 h-4" />
                Add Transaction
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EBEBEB] text-[11px] font-medium text-[#888888] uppercase">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EBEBEB] text-sm">
                {transactions.map((tx) => {
                  const isInflow =
                    tx.transactionType === 'money_received' ||
                    tx.transactionType === 'repayment_received';
                  return (
                    <tr key={tx.id} className="hover:bg-[#FAFAFA]">
                      <td className="py-3 px-4 text-xs text-[#666666] whitespace-nowrap">
                        {formatDate(tx.transactionDate)}
                      </td>
                      <td className="py-3 px-4">
                        <Badge variant={isInflow ? 'income' : 'expense'}>
                          {TYPE_LABELS[tx.transactionType]}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#252323]">
                        {tx.description || '—'}
                      </td>
                      <td className="py-3 px-4 text-xs capitalize text-[#666666]">
                        {tx.paymentStatus}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-semibold whitespace-nowrap ${
                          isInflow ? 'text-[#16A34A]' : 'text-[#252323]'
                        }`}
                      >
                        {isInflow ? '+' : '-'}
                        {formatCurrency(tx.amount)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setDeletingTxId(tx.id)}
                          className="p-1.5 text-[#888888] hover:text-[#C93B3B] rounded-lg"
                          aria-label="Delete transaction"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <RelativeTransactionModal
        isOpen={addTxOpen}
        onClose={() => setAddTxOpen(false)}
        defaultRelativeId={summary.relative.id}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingTxId)}
        onClose={() => setDeletingTxId(null)}
        onConfirm={() => {
          if (deletingTxId) deleteRelativeTransaction(deletingTxId);
          setDeletingTxId(null);
        }}
        title="Delete Transaction"
        message="Are you sure you want to delete this relative transaction? This will recalculate the pending balance."
      />

      <ConfirmDialog
        isOpen={confirmDeleteRelative}
        onClose={() => setConfirmDeleteRelative(false)}
        onConfirm={async () => {
          try {
            setDeleteError(null);
            await deleteRelative(summary.relative.id);
            navigate('/relatives');
          } catch (err) {
            setDeleteError(
              err instanceof Error ? err.message : 'Failed to delete relative.'
            );
            setConfirmDeleteRelative(false);
          }
        }}
        title="Delete Relative?"
        message="Are you sure you want to delete this relative? This action cannot be undone."
        confirmLabel="Delete"
      />
    </div>
  );
};
