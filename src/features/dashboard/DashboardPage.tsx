import { format } from 'date-fns';
import {
  ArrowDownRight,
  ArrowUpRight,
  Award,
  BarChart3,
  Pencil,
  Plus,
  ShoppingBag,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MonthlyTrendChart } from '../../components/charts/MonthlyTrendChart';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { MonthPicker } from '../../components/common/MonthPicker';
import {
  TransactionFormModal,
  type TransactionModalMode,
} from '../../components/forms/TransactionFormModal';
import { useHomeFinance } from '../../hooks/useHomeFinance';
import { useRelatives } from '../../hooks/useRelatives';
import {
  computeDashboardSummary,
  computeMonthlyTrend,
} from '../../services/local/analyticsService';
import type { Transaction } from '../../types/finance';
import { formatCurrency, formatDate, formatMonthLabel } from '../../utils/format';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    activeModule,
    transactions,
    categories,
    settings,
    deleteTransaction,
    getCategoryName,
    isHomeUser,
    homeUsers,
  } = useHomeFinance();
  const isHome = activeModule === 'home';
  const moduleLabel = isHome ? 'Home Finance' : 'Personal Finance';
  const { overviewSummary, getRelativeName } = useRelatives();

  const [selectedMonth, setSelectedMonth] = useState<string>(
    format(new Date(), 'yyyy-MM')
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState<TransactionModalMode>('income');
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [deletingTx, setDeletingTx] = useState<Transaction | null>(null);

  const summary = useMemo(
    () => computeDashboardSummary(transactions, categories, selectedMonth),
    [transactions, categories, selectedMonth]
  );

  const incomeTrend = useMemo(
    () => computeMonthlyTrend(transactions, 'income', 6, selectedMonth),
    [transactions, selectedMonth]
  );

  const expenseTrend = useMemo(
    () => computeMonthlyTrend(transactions, 'expense', 6, selectedMonth),
    [transactions, selectedMonth]
  );

  const recentTransactions = useMemo(
    () => transactions.slice(0, 6),
    [transactions]
  );

  const openAddModal = (type: TransactionModalMode) => {
    setEditingTx(null);
    setModalType(type);
    setModalOpen(true);
  };

  const openEditModal = (tx: Transaction) => {
    setEditingTx(tx);
    setModalType(tx.transactionType);
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Dashboard Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#252323] bg-[#F5F5F5] px-2.5 py-0.5 rounded-[10px] border border-[#252323]/15">
              {moduleLabel}
            </span>
            <span className="text-xs text-[#666666]">
              {format(new Date(), 'dd MMM yyyy')}
            </span>
          </div>
          <h2 className="mt-1.5 text-xl sm:text-2xl font-bold text-[#252323] tracking-tight">
            Welcome back, {settings.profileName.split(' ')[0]}
          </h2>
          <p className="text-sm text-[#666666]">
            Independent overview of household income and expenses for{' '}
            <span className="font-medium text-[#252323]">
              {formatMonthLabel(selectedMonth)}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <MonthPicker value={selectedMonth} onChange={setSelectedMonth} />
          <Button onClick={() => openAddModal('income')}>
            <Plus className="w-4 h-4" />
            Add Transaction
          </Button>
        </div>
      </div>

      {/* 4 Independent Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: Total Home Income */}
        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-[#666666]">
                {isHome ? 'Total Home Income' : 'Total Personal Income'}
              </p>
              <p className="mt-2 text-2xl font-bold text-[#252323] tracking-tight">
                {formatCurrency(summary.totalIncome)}
              </p>
            </div>
            <div className="w-10 h-10 rounded-[10px] bg-[#F5F5F5] text-[#252323] flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-xs">
            <span
              className={`inline-flex items-center gap-0.5 font-medium ${
                summary.incomeChangePercent >= 0
                  ? 'text-[#252323]'
                  : 'text-[#C93B3B]'
              }`}
            >
              {summary.incomeChangePercent >= 0 ? (
                <ArrowUpRight className="w-3.5 h-3.5" />
              ) : (
                <ArrowDownRight className="w-3.5 h-3.5" />
              )}
              {Math.abs(summary.incomeChangePercent)}%
            </span>
            <span className="text-[#666666]">vs previous month</span>
          </div>
        </Card>

        {/* Card 2: Total Home Expenses */}
        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-[#666666]">
                {isHome ? 'Total Home Expenses' : 'Total Personal Expenses'}
              </p>
              <p className="mt-2 text-2xl font-bold text-[#252323] tracking-tight">
                {formatCurrency(summary.totalExpenses)}
              </p>
            </div>
            <div className="w-10 h-10 rounded-[10px] bg-[#FDF2F2] text-[#C93B3B] flex items-center justify-center">
              <TrendingDown className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-xs">
            <span
              className={`inline-flex items-center gap-0.5 font-medium ${
                summary.expenseChangePercent <= 0
                  ? 'text-[#252323]'
                  : 'text-[#C93B3B]'
              }`}
            >
              {summary.expenseChangePercent >= 0 ? (
                <ArrowUpRight className="w-3.5 h-3.5" />
              ) : (
                <ArrowDownRight className="w-3.5 h-3.5" />
              )}
              {Math.abs(summary.expenseChangePercent)}%
            </span>
            <span className="text-[#666666]">vs previous month</span>
          </div>
        </Card>

        {/* Card 3: Top Income Source */}
        <Card>
          <div className="flex items-start justify-between">
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#666666]">
                Top Income Source
              </p>
              <p className="mt-2 text-lg font-bold text-[#252323] truncate">
                {summary.topIncomeSource?.categoryName ?? 'No income yet'}
              </p>
            </div>
            <div className="w-10 h-10 rounded-[10px] bg-[#F5F5F5] text-[#252323] flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs">
            <span className="font-semibold text-[#252323]">
              {summary.topIncomeSource
                ? formatCurrency(summary.topIncomeSource.amount)
                : '₹0'}
            </span>
            <span className="text-[#666666]">
              {summary.topIncomeSource
                ? `${summary.topIncomeSource.percentage}% of income`
                : '0%'}
            </span>
          </div>
        </Card>

        {/* Card 4: Top Spending Category */}
        <Card>
          <div className="flex items-start justify-between">
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#666666]">
                Top Spending Category
              </p>
              <p className="mt-2 text-lg font-bold text-[#252323] truncate">
                {summary.topSpendingCategory?.categoryName ?? 'No expenses yet'}
              </p>
            </div>
            <div className="w-10 h-10 rounded-[10px] bg-[#F5F5F5] text-[#252323] border border-[#EAEAEA] flex items-center justify-center shrink-0">
              <ShoppingBag className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs">
            <span className="font-semibold text-[#252323]">
              {summary.topSpendingCategory
                ? formatCurrency(summary.topSpendingCategory.amount)
                : '₹0'}
            </span>
            <span className="text-[#666666]">
              {summary.topSpendingCategory
                ? `${summary.topSpendingCategory.percentage}% of expenses`
                : '0%'}
            </span>
          </div>
        </Card>
      </div>

      {/* Charts Row: Independent Income & Expense Overviews */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-[#252323]">
                Monthly Income Overview
              </h3>
              <p className="text-xs text-[#666666]">
                6-month household income trend
              </p>
            </div>
            <Badge variant="income">Income</Badge>
          </div>
          {incomeTrend.every((p) => p.total === 0) ? (
            <EmptyState
              icon={<TrendingUp className="w-5 h-5" />}
              title="No income recorded yet"
              description="Add your first income transaction to see monthly trends."
              action={
                <Button size="sm" onClick={() => openAddModal('income')}>
                  <Plus className="w-3.5 h-3.5" />
                  Add Income
                </Button>
              }
            />
          ) : (
            <MonthlyTrendChart
              data={incomeTrend}
              color="#252323"
              label="Income"
            />
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-[#252323]">
                Monthly Expense Overview
              </h3>
              <p className="text-xs text-[#666666]">
                6-month household expense trend
              </p>
            </div>
            <Badge variant="neutral">Expenses</Badge>
          </div>
          {expenseTrend.every((p) => p.total === 0) ? (
            <EmptyState
              icon={<TrendingDown className="w-5 h-5" />}
              title="No expenses recorded yet"
              description="Add your first expense transaction to see monthly trends."
              action={
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => openAddModal('expense')}
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Expense
                </Button>
              }
            />
          ) : (
            <MonthlyTrendChart
              data={expenseTrend}
              color="#252323"
              label="Expenses"
            />
          )}
        </Card>
      </div>

      {/* Breakdowns Row: Income Sources & Expense Categories */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Income Sources */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-[#252323]">
                Income Sources
              </h3>
              <p className="text-xs text-[#666666]">
                {formatMonthLabel(selectedMonth)} breakdown
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/transactions?type=income')}
            >
              View All
            </Button>
          </div>

          {summary.incomeBreakdown.length === 0 ? (
            <EmptyState
              icon={<TrendingUp className="w-5 h-5" />}
              title="No income recorded"
              description={`No income transactions found for ${formatMonthLabel(selectedMonth)}.`}
            />
          ) : (
            <div className="space-y-3.5">
              {summary.incomeBreakdown.map((item) => (
                <div key={item.categoryId}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="font-medium text-[#252323]">
                      {item.categoryName}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#252323]">
                        {formatCurrency(item.amount)}
                      </span>
                      <span className="text-xs text-[#666666] w-11 text-right">
                        {item.percentage}%
                      </span>
                    </div>
                  </div>
                  <div className="h-2 w-full bg-[#F5F5F5] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#252323] rounded-full"
                      style={{ width: `${Math.min(item.percentage, 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Expense Categories */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-[#252323]">
                Expense Categories
              </h3>
              <p className="text-xs text-[#666666]">
                {formatMonthLabel(selectedMonth)} breakdown
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/transactions?type=expense')}
            >
              View All
            </Button>
          </div>

          {summary.expenseBreakdown.length === 0 ? (
            <EmptyState
              icon={<TrendingDown className="w-5 h-5" />}
              title="No expenses recorded"
              description={`No expense transactions found for ${formatMonthLabel(selectedMonth)}.`}
            />
          ) : (
            <div className="space-y-3.5">
              {summary.expenseBreakdown.map((item) => (
                <div key={item.categoryId}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="font-medium text-[#252323]">
                      {item.categoryName}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#252323]">
                        {formatCurrency(item.amount)}
                      </span>
                      <span className="text-xs text-[#666666] w-11 text-right">
                        {item.percentage}%
                      </span>
                    </div>
                  </div>
                  <div className="h-2 w-full bg-[#F5F5F5] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#252323] rounded-full"
                      style={{ width: `${Math.min(item.percentage, 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Recent Transactions & Quick Actions */}
      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        <Card className="xl:col-span-3" padding="none">
          <div className="px-5 py-4 border-b border-[#EAEAEA] flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-[#252323]">
                Recent Transactions
              </h3>
              <p className="text-xs text-[#666666]">
                Latest household income and expense records
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/transactions')}
            >
              View All
            </Button>
          </div>

          {recentTransactions.length === 0 ? (
            <EmptyState
              icon={<BarChart3 className="w-5 h-5" />}
              title="No transactions found"
              description="Add your first household income or expense to get started."
              action={
                <div className="flex items-center gap-2">
                  <Button size="sm" onClick={() => openAddModal('income')}>
                    <Plus className="w-3.5 h-3.5" />
                    Add Income
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openAddModal('expense')}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Expense
                  </Button>
                </div>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#EAEAEA] bg-[#F5F5F5]/60 text-[11px] font-semibold uppercase tracking-wider text-[#666666]">
                    <th className="py-3 px-5">Transaction</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4 text-left">Added by</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    {!isHomeUser && <th className="py-3 px-5 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEFEF] text-sm">
                  {recentTransactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-[#F5F5F5]/60">
                      <td className="py-3 px-5 font-medium text-[#252323] max-w-[220px] truncate">
                        {tx.title || tx.description || getCategoryName(tx.categoryId)}
                      </td>
                      <td className="py-3 px-4 text-[#252323]">
                        {getCategoryName(tx.categoryId)}
                      </td>
                      <td className="py-3 px-4">
                        <Badge
                          variant={
                            tx.transactionType === 'income'
                              ? 'income'
                              : 'expense'
                          }
                        >
                          {tx.transactionType === 'income'
                            ? 'Income'
                            : 'Expense'}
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
                      {!isHomeUser && (
                        <td className="py-3 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              onClick={() => openEditModal(tx)}
                              className="p-1.5 text-[#666666] hover:text-[#252323] hover:bg-[#F5F5F5] rounded-[8px]"
                              aria-label="Edit transaction"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setDeletingTx(tx)}
                              className="p-1.5 text-[#666666] hover:text-[#C93B3B] hover:bg-[#FDF2F2] rounded-[8px]"
                              aria-label="Delete transaction"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* Quick Actions */}
        <Card className="flex flex-col justify-between">
          <div>
            <h3 className="text-base font-semibold text-[#252323]">
              Quick Actions
            </h3>
            <p className="text-xs text-[#666666] mt-0.5">
              Common Home Finance tasks
            </p>
            <div className="mt-4 space-y-2.5">
              <Button
                className="w-full justify-start"
                onClick={() => openAddModal('income')}
              >
                <Plus className="w-4 h-4" />
                Add Home Income
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => openAddModal('expense')}
              >
                <Plus className="w-4 h-4" />
                Add Home Expense
              </Button>
              <Button
                variant="secondary"
                className="w-full justify-start"
                onClick={() => navigate('/reports')}
              >
                <BarChart3 className="w-4 h-4" />
                View Reports
              </Button>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-[#EAEAEA]">
            <p className="text-[11px] text-[#666666] leading-relaxed">
              Income and expenses are tracked independently to give a clear
              picture of household cashflow.
            </p>
          </div>
        </Card>
      </div>

      {/* Home Users Overview (Owner Only) */}
      {isHome && !isHomeUser && (
        <Card>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-[#252323]">
                Home Users Overview
              </h3>
              <p className="text-xs text-[#666666]">
                Registered household members and their transaction activity
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => navigate('/home-users')}
            >
              Manage Users
            </Button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
            <div className="p-3 rounded-[10px] bg-[#F5F5F5]">
              <p className="text-xs text-[#666666]">Registered Users</p>
              <p className="mt-1 text-lg font-bold text-[#252323]">
                {homeUsers.length}
              </p>
            </div>
            <div className="p-3 rounded-[10px] bg-[#F5F5F5]">
              <p className="text-xs text-[#666666]">Active Users</p>
              <p className="mt-1 text-lg font-bold text-[#252323]">
                {homeUsers.filter((u) => u.status === 'active').length}
              </p>
            </div>
            <div className="p-3 rounded-[10px] bg-[#F5F5F5]">
              <p className="text-xs text-[#666666]">Total Income</p>
              <p className="mt-1 text-lg font-bold text-[#252323]">
                {formatCurrency(summary.totalIncome)}
              </p>
            </div>
            <div className="p-3 rounded-[10px] bg-[#F5F5F5]">
              <p className="text-xs text-[#666666]">Total Expenses</p>
              <p className="mt-1 text-lg font-bold text-[#252323]">
                {formatCurrency(summary.totalExpenses)}
              </p>
            </div>
          </div>

          {homeUsers.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {homeUsers.map((hu) => {
                const count = transactions.filter(
                  (t) => t.createdBy === hu.memberUserId
                ).length;
                return (
                  <div
                    key={hu.id}
                    className="flex items-center justify-between p-3 rounded-[10px] border border-[#EAEAEA] bg-white"
                  >
                    <div>
                      <p className="text-sm font-medium text-[#252323]">
                        {hu.fullName}
                      </p>
                      <p className="text-xs text-[#666666]">
                        {count} {count === 1 ? 'transaction' : 'transactions'}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-medium px-2 py-0.5 rounded-[8px] ${
                        hu.status === 'active'
                          ? 'bg-[#252323] text-white'
                          : 'bg-[#F5F5F5] text-[#666666]'
                      }`}
                    >
                      {hu.status === 'active' ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {/* Relatives Overview */}
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 mb-4 border-b border-[#EBEBEB]">
          <div>
            <h3 className="text-sm font-semibold text-[#252323]">
              Relatives Overview
            </h3>
            <p className="text-xs text-[#666666]">
              Summary of money given, received, and pending with relatives.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/relatives')}
            >
              View all
            </Button>
            <Button size="sm" onClick={() => openAddModal('relatives')}>
              <Plus className="w-3.5 h-3.5" />
              Add
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
          <div className="p-3 rounded-lg bg-[#FAFAFA] border border-[#EBEBEB]">
            <p className="text-xs text-[#666666]">Total Received</p>
            <p className="text-base font-bold text-[#16A34A] mt-0.5">
              {formatCurrency(overviewSummary.totalReceived)}
            </p>
          </div>
          <div className="p-3 rounded-lg bg-[#FAFAFA] border border-[#EBEBEB]">
            <p className="text-xs text-[#666666]">Total Given</p>
            <p className="text-base font-bold text-[#252323] mt-0.5">
              {formatCurrency(overviewSummary.totalGiven)}
            </p>
          </div>
          <div className="p-3 rounded-lg bg-[#FAFAFA] border border-[#EBEBEB]">
            <p className="text-xs text-[#666666]">Total Outstanding</p>
            <p className="text-base font-bold text-[#C93B3B] mt-0.5">
              {formatCurrency(overviewSummary.totalOutstanding)}
            </p>
          </div>
        </div>

        {overviewSummary.recentTransactions.length > 0 && (
          <div className="divide-y divide-[#EBEBEB]">
            {overviewSummary.recentTransactions.map((tx) => {
              const isInflow =
                tx.transactionType === 'money_received' ||
                tx.transactionType === 'repayment_received';
              return (
                <div
                  key={tx.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-[#252323] truncate">
                      {getRelativeName(tx.relativeId)}
                    </p>
                    <p className="text-[#888888]">
                      {formatDate(tx.transactionDate)}
                      {tx.description ? ` • ${tx.description}` : ''}
                    </p>
                  </div>
                  <span
                    className={`font-semibold whitespace-nowrap ${
                      isInflow ? 'text-[#16A34A]' : 'text-[#252323]'
                    }`}
                  >
                    {isInflow ? '+' : '-'}
                    {formatCurrency(tx.amount)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Modals */}
      <TransactionFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        type={modalType}
        editingTransaction={editingTx}
      />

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
