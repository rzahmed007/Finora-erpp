import { format } from 'date-fns';
import {
  ArrowUpDown,
  Eye,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useHomeFinance } from '../../hooks/useHomeFinance';
import { computeCategoryBreakdown } from '../../services/local/analyticsService';
import type { Transaction, TransactionType } from '../../types/finance';
import { formatCurrency, formatDate, getMonthKey } from '../../utils/format';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { Card } from '../common/Card';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { EmptyState } from '../common/EmptyState';
import { Modal } from '../common/Modal';
import { MonthPicker } from '../common/MonthPicker';
import { TransactionFormModal } from '../forms/TransactionFormModal';

interface TransactionLedgerViewProps {
  type: TransactionType;
  title: string;
  subtitle: string;
  addButtonLabel: string;
  categoryColumnLabel: string;
  nameColumnLabel: string;
  summaryTotalLabel: string;
  summaryTopLabel: string;
  summaryCountLabel: string;
}

export const TransactionLedgerView: React.FC<TransactionLedgerViewProps> = ({
  type,
  title,
  subtitle,
  addButtonLabel,
  categoryColumnLabel,
  nameColumnLabel,
  summaryTotalLabel,
  summaryTopLabel,
  summaryCountLabel,
}) => {
  const { transactions, categories, settings, deleteTransaction, getCategoryName } =
    useHomeFinance();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedMonth, setSelectedMonth] = useState(
    format(new Date(), 'yyyy-MM')
  );
  const [sortBy, setSortBy] = useState<'date_desc' | 'date_asc' | 'amount_desc' | 'amount_asc'>('date_desc');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [viewingTx, setViewingTx] = useState<Transaction | null>(null);
  const [deletingTx, setDeletingTx] = useState<Transaction | null>(null);

  const typeCategories = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type]
  );

  const typeTransactions = useMemo(
    () => transactions.filter((t) => t.transactionType === type),
    [transactions, type]
  );

  const monthTransactions = useMemo(() => {
    if (!selectedMonth) return typeTransactions;
    return typeTransactions.filter(
      (t) => getMonthKey(t.transactionDate) === selectedMonth
    );
  }, [typeTransactions, selectedMonth]);

  const monthTotal = useMemo(
    () => monthTransactions.reduce((sum, t) => sum + t.amount, 0),
    [monthTransactions]
  );

  const topCategory = useMemo(() => {
    const breakdown = computeCategoryBreakdown(
      monthTransactions,
      categories,
      type
    );
    return breakdown[0] ?? null;
  }, [monthTransactions, categories, type]);

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return monthTransactions
      .filter((tx) => {
        if (selectedCategory !== 'all' && tx.categoryId !== selectedCategory) {
          return false;
        }
        if (q) {
          const catName = getCategoryName(tx.categoryId).toLowerCase();
          const desc = tx.description.toLowerCase();
          return catName.includes(q) || desc.includes(q);
        }
        return true;
      })
      .sort((a, b) => {
        switch (sortBy) {
          case 'date_asc':
            return (
              new Date(a.transactionDate).getTime() -
              new Date(b.transactionDate).getTime()
            );
          case 'amount_desc':
            return b.amount - a.amount;
          case 'amount_asc':
            return a.amount - b.amount;
          case 'date_desc':
          default:
            return (
              new Date(b.transactionDate).getTime() -
              new Date(a.transactionDate).getTime()
            );
        }
      });
  }, [monthTransactions, selectedCategory, search, sortBy, getCategoryName]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#111111] tracking-tight">
            {title}
          </h2>
          <p className="text-sm text-[#777777]">{subtitle}</p>
        </div>
        <Button
          onClick={() => {
            setEditingTx(null);
            setModalOpen(true);
          }}
        >
          <Plus className="w-4 h-4" />
          {addButtonLabel}
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <p className="text-xs font-medium text-[#777777]">
            {summaryTotalLabel}
          </p>
          <p className="mt-2 text-2xl font-bold text-[#111111]">
            {formatCurrency(monthTotal)}
          </p>
        </Card>
        <Card>
          <p className="text-xs font-medium text-[#777777]">
            {summaryTopLabel}
          </p>
          <p className="mt-2 text-lg font-bold text-[#111111] truncate">
            {topCategory ? topCategory.categoryName : '—'}
          </p>
          {topCategory && (
            <p className="text-xs text-[#777777] mt-0.5">
              {formatCurrency(topCategory.amount)} ({topCategory.percentage}%)
            </p>
          )}
        </Card>
        <Card>
          <p className="text-xs font-medium text-[#777777]">
            {summaryCountLabel}
          </p>
          <p className="mt-2 text-2xl font-bold text-[#111111]">
            {monthTransactions.length}
          </p>
        </Card>
      </div>

      {/* Filters & Table */}
      <Card padding="none">
        <div className="p-4 border-b border-[#E5E7E5] flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by description or category..."
              className="w-full h-9 pl-9 pr-3 text-sm bg-white border border-[#E5E7E5] rounded-[10px] focus:outline-none focus:border-[#1B4720]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="h-9 px-3 text-sm bg-white border border-[#E5E7E5] rounded-[10px] focus:outline-none focus:border-[#1B4720]"
              aria-label="Filter by category"
            >
              <option value="all">All Categories</option>
              {typeCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>

            <MonthPicker
              value={selectedMonth}
              onChange={setSelectedMonth}
              allowClear
              className="h-9"
            />

            <div className="inline-flex items-center gap-1.5">
              <ArrowUpDown className="w-3.5 h-3.5 text-[#777777]" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="h-9 px-2.5 text-sm bg-white border border-[#E5E7E5] rounded-[10px] focus:outline-none focus:border-[#1B4720]"
                aria-label="Sort transactions"
              >
                <option value="date_desc">Newest First</option>
                <option value="date_asc">Oldest First</option>
                <option value="amount_desc">Highest Amount</option>
                <option value="amount_asc">Lowest Amount</option>
              </select>
            </div>
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <EmptyState
            icon={<Search className="w-5 h-5" />}
            title={
              typeTransactions.length === 0
                ? type === 'income'
                  ? 'No income recorded yet'
                  : 'No expenses recorded yet'
                : 'No matching records'
            }
            description={
              typeTransactions.length === 0
                ? type === 'income'
                  ? 'Add your first income transaction.'
                  : 'Add your first expense transaction.'
                : 'Try adjusting your search, category, or month filter.'
            }
            action={
              typeTransactions.length === 0 ? (
                <Button
                  size="sm"
                  onClick={() => {
                    setEditingTx(null);
                    setModalOpen(true);
                  }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  {addButtonLabel}
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E7E5] bg-[#F7F8F7]/60 text-[11px] font-semibold uppercase tracking-wider text-[#777777]">
                  <th className="py-3 px-5">{categoryColumnLabel}</th>
                  <th className="py-3 px-4">{nameColumnLabel}</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEFEF] text-sm">
                {filteredTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[#F7F8F7]/60">
                    <td className="py-3 px-5">
                      <Badge variant={type === 'income' ? 'income' : 'neutral'}>
                        {getCategoryName(tx.categoryId)}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-[#111111] font-medium max-w-[260px] truncate">
                      {tx.description || '—'}
                    </td>
                    <td className="py-3 px-4 text-[#777777] whitespace-nowrap">
                      {formatDate(tx.transactionDate, settings.dateFormat)}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-semibold whitespace-nowrap ${
                        type === 'income' ? 'text-[#1B4720]' : 'text-[#111111]'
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

      {/* Add / Edit Modal */}
      <TransactionFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        type={type}
        editingTransaction={editingTx}
      />

      {/* View Details Modal */}
      <Modal
        isOpen={Boolean(viewingTx)}
        onClose={() => setViewingTx(null)}
        title={type === 'income' ? 'Income Details' : 'Expense Details'}
        maxWidth="sm"
      >
        {viewingTx && (
          <div className="space-y-3 text-sm">
            <div className="flex justify-between py-2 border-b border-[#EFEFEF]">
              <span className="text-[#777777]">Amount</span>
              <span className="font-bold text-[#111111]">
                {formatCurrency(viewingTx.amount)}
              </span>
            </div>
            <div className="flex justify-between py-2 border-b border-[#EFEFEF]">
              <span className="text-[#777777]">{categoryColumnLabel}</span>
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

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(deletingTx)}
        onClose={() => setDeletingTx(null)}
        onConfirm={() => {
          if (deletingTx) deleteTransaction(deletingTx.id);
        }}
        title={`Delete ${type === 'income' ? 'Income' : 'Expense'}`}
        message="Are you sure you want to delete this record? This action cannot be undone."
      />
    </div>
  );
};
