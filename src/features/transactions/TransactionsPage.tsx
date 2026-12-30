import { ArrowUpDown, Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { Modal } from '../../components/common/Modal';
import { MonthPicker } from '../../components/common/MonthPicker';
import { TransactionFormModal } from '../../components/forms/TransactionFormModal';
import { useHomeFinance } from '../../hooks/useHomeFinance';
import type { Transaction, TransactionType } from '../../types/finance';
import { formatCurrency, formatDate, getMonthKey } from '../../utils/format';

export const TransactionsPage: React.FC = () => {
  const {
    transactions,
    categories,
    settings,
    deleteTransaction,
    getCategoryName,
    isHomeUser,
    homeUsers,
  } = useHomeFinance();
  const [userFilter, setUserFilter] = useState<string>('all');
  const [searchParams, setSearchParams] = useSearchParams();

  const initialType = searchParams.get('type');
  const typeFilter: 'all' | TransactionType =
    initialType === 'income' || initialType === 'expense' ? initialType : 'all';

  const setTypeFilter = (next: 'all' | TransactionType) => {
    if (next === 'all') {
      searchParams.delete('type');
    } else {
      searchParams.set('type', next);
    }
    setSearchParams(searchParams, { replace: true });
  };

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [monthFilter, setMonthFilter] = useState('');
  const [sortBy, setSortBy] = useState<'date_desc' | 'date_asc' | 'amount_desc'>('date_desc');

  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState<TransactionType>('income');
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [viewingTx, setViewingTx] = useState<Transaction | null>(null);
  const [deletingTx, setDeletingTx] = useState<Transaction | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions
      .filter((tx) => {
        if (userFilter !== 'all' && tx.createdBy !== userFilter) return false;
        if (typeFilter !== 'all' && tx.transactionType !== typeFilter) {
          return false;
        }
        if (categoryFilter !== 'all' && tx.categoryId !== categoryFilter) {
          return false;
        }
        if (monthFilter && getMonthKey(tx.transactionDate) !== monthFilter) {
          return false;
        }
        if (q) {
          const desc = tx.description.toLowerCase();
          const cat = getCategoryName(tx.categoryId).toLowerCase();
          return desc.includes(q) || cat.includes(q);
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'date_asc') {
          return (
            new Date(a.transactionDate).getTime() -
            new Date(b.transactionDate).getTime()
          );
        }
        if (sortBy === 'amount_desc') {
          return b.amount - a.amount;
        }
        return (
          new Date(b.transactionDate).getTime() -
          new Date(a.transactionDate).getTime()
        );
      });
  }, [
    transactions,
    typeFilter,
    categoryFilter,
    monthFilter,
    search,
    sortBy,
    getCategoryName,
  ]);

  const summary = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of filtered) {
      if (tx.transactionType === 'income') income += tx.amount;
      else expense += tx.amount;
    }
    return { income, expense, net: income - expense };
  }, [filtered]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#252323] tracking-tight">
            Transactions
          </h2>
          <p className="text-sm text-[#666666]">
            Income, expenses, and transaction history in one place.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            size="sm"
            className="flex-1 sm:flex-none whitespace-nowrap"
            onClick={() => {
              setEditingTx(null);
              setModalType('income');
              setModalOpen(true);
            }}
          >
            <Plus className="w-4 h-4 shrink-0" />
            Add Income
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="flex-1 sm:flex-none whitespace-nowrap"
            onClick={() => {
              setEditingTx(null);
              setModalType('expense');
              setModalOpen(true);
            }}
          >
            <Plus className="w-4 h-4 shrink-0" />
            Add Expense
          </Button>
        </div>
      </div>

      {/* Minimal Segmented Tabs + Compact Summary */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div
          className="inline-flex p-1 bg-[#F5F5F5] border border-[#EAEAEA] rounded-[12px] self-start"
          role="tablist"
          aria-label="Transaction type"
        >
          {(
            [
              { key: 'all', label: 'All' },
              { key: 'income', label: 'Income' },
              { key: 'expense', label: 'Expenses' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={typeFilter === tab.key}
              onClick={() => setTypeFilter(tab.key)}
              className={`px-4 py-1.5 text-sm font-medium rounded-[9px] transition-all ${
                typeFilter === tab.key
                  ? 'bg-[#252323] text-white shadow-sm'
                  : 'text-[#666666] hover:text-[#252323]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-sm">
          {typeFilter !== 'expense' && (
            <div className="flex items-center gap-1.5">
              <span className="text-[#666666]">Income:</span>
              <span className="font-semibold text-[#16A34A]">
                {formatCurrency(summary.income)}
              </span>
            </div>
          )}
          {typeFilter !== 'income' && (
            <div className="flex items-center gap-1.5">
              <span className="text-[#666666]">Expenses:</span>
              <span className="font-semibold text-[#C93B3B]">
                {formatCurrency(summary.expense)}
              </span>
            </div>
          )}
          {typeFilter === 'all' && (
            <div className="flex items-center gap-1.5">
              <span className="text-[#666666]">Net:</span>
              <span className="font-semibold text-[#252323]">
                {formatCurrency(summary.net)}
              </span>
            </div>
          )}
        </div>
      </div>

      <Card padding="none">
        <div className="p-4 border-b border-[#EAEAEA] flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#666666] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search transactions..."
              className="w-full h-9 pl-9 pr-3 text-sm bg-white border border-[#EAEAEA] rounded-[10px] focus:outline-none focus:border-[#252323]"
            />
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-9 w-full sm:w-auto px-3 text-sm bg-white border border-[#EAEAEA] rounded-[10px]"
              aria-label="Filter by category"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.type})
                </option>
              ))}
            </select>

            {!isHomeUser && homeUsers.length > 0 && (
              <select
                value={userFilter}
                onChange={(e) => setUserFilter(e.target.value)}
                className="h-9 w-full sm:w-auto px-3 text-sm bg-white border border-[#EAEAEA] rounded-[10px]"
                aria-label="Filter by user"
              >
                <option value="all">All Users</option>
                {homeUsers.map((hu) => (
                  <option key={hu.id} value={hu.memberUserId}>
                    {hu.fullName}
                  </option>
                ))}
              </select>
            )}

            <div className="w-full sm:w-auto [&>div]:w-full [&_button]:w-full [&_button]:justify-between">
              <MonthPicker
                value={monthFilter}
                onChange={setMonthFilter}
                allowClear
              />
            </div>

            <div className="inline-flex items-center gap-1.5 w-full sm:w-auto">
              <ArrowUpDown className="w-3.5 h-3.5 text-[#666666] shrink-0" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="h-9 w-full sm:w-auto px-2.5 text-sm bg-white border border-[#EAEAEA] rounded-[10px]"
                aria-label="Sort transactions"
              >
                <option value="date_desc">Newest First</option>
                <option value="date_asc">Oldest First</option>
                <option value="amount_desc">Highest Amount</option>
              </select>
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={<Search className="w-5 h-5" />}
            title="No transactions found"
            description={
              transactions.length === 0
                ? 'Start by adding your first income or expense transaction.'
                : 'Try clearing or adjusting your filters.'
            }
            action={
              transactions.length === 0 ? (
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    onClick={() => {
                      setEditingTx(null);
                      setModalType('income');
                      setModalOpen(true);
                    }}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Income
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setEditingTx(null);
                      setModalType('expense');
                      setModalOpen(true);
                    }}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Expense
                  </Button>
                </div>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EAEAEA] bg-[#F5F5F5]/60 text-[11px] font-semibold uppercase tracking-wider text-[#666666]">
                  <th className="py-3 px-5">Transaction Name</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Added by</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEFEF] text-sm">
                {filtered.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[#F5F5F5]/60">
                    <td className="py-3 px-5 font-medium text-[#252323] max-w-[240px] truncate">
                      {tx.title || tx.description || getCategoryName(tx.categoryId)}
                    </td>
                    <td className="py-3 px-4 text-[#252323]">
                      {getCategoryName(tx.categoryId)}
                    </td>
                    <td className="py-3 px-4">
                      <Badge
                        variant={
                          tx.transactionType === 'income' ? 'income' : 'expense'
                        }
                      >
                        {tx.transactionType === 'income' ? 'Income' : 'Expense'}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-[#666666] whitespace-nowrap">
                      {formatDate(tx.transactionDate, settings.dateFormat)}
                    </td>
                    <td className="py-3 px-4 text-[#252323] whitespace-nowrap">
                      {tx.createdByName || settings.profileName || 'Owner'}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-semibold whitespace-nowrap ${
                        tx.transactionType === 'income'
                          ? 'text-[#252323]'
                          : 'text-[#252323]'
                      }`}
                    >
                      {formatCurrency(tx.amount)}
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => setViewingTx(tx)}
                          className="p-1.5 text-[#666666] hover:text-[#252323] hover:bg-[#F5F5F5] rounded-[8px]"
                          aria-label="View details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        {!isHomeUser && (
                          <>
                            <button
                              onClick={() => {
                                setEditingTx(tx);
                                setModalType(tx.transactionType);
                                setModalOpen(true);
                              }}
                              className="p-1.5 text-[#666666] hover:text-[#252323] hover:bg-[#F5F5F5] rounded-[8px]"
                              aria-label="Edit"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setDeletingTx(tx)}
                              className="p-1.5 text-[#666666] hover:text-[#C93B3B] hover:bg-[#FDF2F2] rounded-[8px]"
                              aria-label="Delete"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <TransactionFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        type={modalType}
        editingTransaction={editingTx}
      />

      <Modal
        isOpen={Boolean(viewingTx)}
        onClose={() => setViewingTx(null)}
        title="Transaction Details"
        maxWidth="sm"
      >
        {viewingTx && (
          <div className="space-y-3 text-sm">
            <div className="flex justify-between py-2 border-b border-[#EFEFEF]">
              <span className="text-[#666666]">Type</span>
              <Badge
                variant={
                  viewingTx.transactionType === 'income' ? 'income' : 'expense'
                }
              >
                {viewingTx.transactionType === 'income' ? 'Income' : 'Expense'}
              </Badge>
            </div>
            <div className="flex justify-between py-2 border-b border-[#EFEFEF]">
              <span className="text-[#666666]">Amount</span>
              <span className="font-bold text-[#252323]">
                {formatCurrency(viewingTx.amount)}
              </span>
            </div>
            <div className="flex justify-between py-2 border-b border-[#EFEFEF]">
              <span className="text-[#666666]">Category</span>
              <span className="font-medium text-[#252323]">
                {getCategoryName(viewingTx.categoryId)}
              </span>
            </div>
            <div className="flex justify-between py-2 border-b border-[#EFEFEF]">
              <span className="text-[#666666]">Date</span>
              <span className="text-[#252323]">
                {formatDate(viewingTx.transactionDate, settings.dateFormat)}
              </span>
            </div>
            <div className="py-2">
              <span className="text-[#666666] block mb-1">Description</span>
              <p className="text-[#252323]">
                {viewingTx.description || 'No description provided'}
              </p>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deletingTx)}
        onClose={() => setDeletingTx(null)}
        onConfirm={() => {
          if (deletingTx) deleteTransaction(deletingTx.id);
        }}
        title="Delete Transaction"
        message="Are you sure you want to delete this transaction? This action cannot be undone."
      />
    </div>
  );
};
