import { ArrowUpDown, Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import React, { useMemo, useState } from 'react';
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
  const { transactions, categories, settings, deleteTransaction, getCategoryName } =
    useHomeFinance();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#111111] tracking-tight">
            Transactions
          </h2>
          <p className="text-sm text-[#777777]">
            Complete transaction history for Home Finance.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            onClick={() => {
              setEditingTx(null);
              setModalType('income');
              setModalOpen(true);
            }}
          >
            <Plus className="w-4 h-4" />
            Add Income
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setEditingTx(null);
              setModalType('expense');
              setModalOpen(true);
            }}
          >
            <Plus className="w-4 h-4" />
            Add Expense
          </Button>
        </div>
      </div>

      <Card padding="none">
        <div className="p-4 border-b border-[#E5E7E5] flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search transactions..."
              className="w-full h-9 pl-9 pr-3 text-sm bg-white border border-[#E5E7E5] rounded-[10px] focus:outline-none focus:border-[#1B4720]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={typeFilter}
              onChange={(e) =>
                setTypeFilter(e.target.value as typeof typeFilter)
              }
              className="h-9 px-3 text-sm bg-white border border-[#E5E7E5] rounded-[10px]"
              aria-label="Filter by type"
            >
              <option value="all">All Types</option>
              <option value="income">Income Only</option>
              <option value="expense">Expense Only</option>
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-9 px-3 text-sm bg-white border border-[#E5E7E5] rounded-[10px]"
              aria-label="Filter by category"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.type})
                </option>
              ))}
            </select>

            <MonthPicker
              value={monthFilter}
              onChange={setMonthFilter}
              allowClear
            />

            <div className="inline-flex items-center gap-1.5">
              <ArrowUpDown className="w-3.5 h-3.5 text-[#777777]" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="h-9 px-2.5 text-sm bg-white border border-[#E5E7E5] rounded-[10px]"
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
                <tr className="border-b border-[#E5E7E5] bg-[#F7F8F7]/60 text-[11px] font-semibold uppercase tracking-wider text-[#777777]">
                  <th className="py-3 px-5">Transaction Name</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEFEF] text-sm">
                {filtered.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[#F7F8F7]/60">
                    <td className="py-3 px-5 font-medium text-[#111111] max-w-[240px] truncate">
                      {tx.description || getCategoryName(tx.categoryId)}
                    </td>
                    <td className="py-3 px-4 text-[#333333]">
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
                    <td className="py-3 px-4 text-[#777777] whitespace-nowrap">
                      {formatDate(tx.transactionDate, settings.dateFormat)}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-semibold whitespace-nowrap ${
                        tx.transactionType === 'income'
                          ? 'text-[#1B4720]'
                          : 'text-[#111111]'
                      }`}
                    >
                      {formatCurrency(tx.amount)}
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => setViewingTx(tx)}
                          className="p-1.5 text-[#777777] hover:text-[#111111] hover:bg-[#F7F8F7] rounded-[8px]"
                          aria-label="View details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            setEditingTx(tx);
                            setModalType(tx.transactionType);
                            setModalOpen(true);
                          }}
                          className="p-1.5 text-[#777777] hover:text-[#111111] hover:bg-[#F7F8F7] rounded-[8px]"
                          aria-label="Edit"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeletingTx(tx)}
                          className="p-1.5 text-[#777777] hover:text-[#D14343] hover:bg-[#FDF2F2] rounded-[8px]"
                          aria-label="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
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
              <span className="text-[#777777]">Type</span>
              <Badge
                variant={
                  viewingTx.transactionType === 'income' ? 'income' : 'expense'
                }
              >
                {viewingTx.transactionType === 'income' ? 'Income' : 'Expense'}
              </Badge>
            </div>
            <div className="flex justify-between py-2 border-b border-[#EFEFEF]">
              <span className="text-[#777777]">Amount</span>
              <span className="font-bold text-[#111111]">
                {formatCurrency(viewingTx.amount)}
              </span>
            </div>
            <div className="flex justify-between py-2 border-b border-[#EFEFEF]">
              <span className="text-[#777777]">Category</span>
              <span className="font-medium text-[#111111]">
                {getCategoryName(viewingTx.categoryId)}
              </span>
            </div>
            <div className="flex justify-between py-2 border-b border-[#EFEFEF]">
              <span className="text-[#777777]">Date</span>
              <span className="text-[#111111]">
                {formatDate(viewingTx.transactionDate, settings.dateFormat)}
              </span>
            </div>
            <div className="py-2">
              <span className="text-[#777777] block mb-1">Description</span>
              <p className="text-[#111111]">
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
