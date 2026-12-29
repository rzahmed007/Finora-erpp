import {
  endOfMonth,
  endOfYear,
  format,
  startOfMonth,
  startOfYear,
  subMonths,
} from 'date-fns';
import { BarChart3, FileDown } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { MonthlyTrendChart } from '../../components/charts/MonthlyTrendChart';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { EmptyState } from '../../components/common/EmptyState';
import { useHomeFinance } from '../../hooks/useHomeFinance';
import {
  computeCategoryBreakdown,
  computeMonthlyTrend,
} from '../../services/local/analyticsService';
import type { ReportRange } from '../../types/finance';
import { formatCurrency } from '../../utils/format';
import { generateMonthlyFinancialReportPdf } from '../../utils/pdfReportExport';

export const ReportsPage: React.FC = () => {
  const { transactions, categories, activeModule, settings, getCategoryName } =
    useHomeFinance();
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [range, setRange] = useState<ReportRange>('this_month');
  const [customStart, setCustomStart] = useState(
    format(startOfMonth(new Date()), 'yyyy-MM-dd')
  );
  const [customEnd, setCustomEnd] = useState(
    format(endOfMonth(new Date()), 'yyyy-MM-dd')
  );

  const { startDate, endDate } = useMemo(() => {
    const now = new Date();
    switch (range) {
      case 'this_month':
        return {
          startDate: format(startOfMonth(now), 'yyyy-MM-dd'),
          endDate: format(endOfMonth(now), 'yyyy-MM-dd'),
        };
      case 'last_month': {
        const last = subMonths(now, 1);
        return {
          startDate: format(startOfMonth(last), 'yyyy-MM-dd'),
          endDate: format(endOfMonth(last), 'yyyy-MM-dd'),
        };
      }
      case 'last_3_months':
        return {
          startDate: format(startOfMonth(subMonths(now, 2)), 'yyyy-MM-dd'),
          endDate: format(endOfMonth(now), 'yyyy-MM-dd'),
        };
      case 'last_6_months':
        return {
          startDate: format(startOfMonth(subMonths(now, 5)), 'yyyy-MM-dd'),
          endDate: format(endOfMonth(now), 'yyyy-MM-dd'),
        };
      case 'this_year':
        return {
          startDate: format(startOfYear(now), 'yyyy-MM-dd'),
          endDate: format(endOfYear(now), 'yyyy-MM-dd'),
        };
      case 'custom':
      default:
        return { startDate: customStart, endDate: customEnd };
    }
  }, [range, customStart, customEnd]);

  const filteredTransactions = useMemo(
    () =>
      transactions.filter(
        (t) => t.transactionDate >= startDate && t.transactionDate <= endDate
      ),
    [transactions, startDate, endDate]
  );

  // Independent Income Report Metrics
  const totalIncome = useMemo(
    () =>
      filteredTransactions
        .filter((t) => t.transactionType === 'income')
        .reduce((sum, t) => sum + t.amount, 0),
    [filteredTransactions]
  );

  const incomeBreakdown = useMemo(
    () => computeCategoryBreakdown(filteredTransactions, categories, 'income'),
    [filteredTransactions, categories]
  );

  const incomeTrend = useMemo(
    () => computeMonthlyTrend(transactions, 'income', 6),
    [transactions]
  );

  // Independent Expense Report Metrics
  const totalExpenses = useMemo(
    () =>
      filteredTransactions
        .filter((t) => t.transactionType === 'expense')
        .reduce((sum, t) => sum + t.amount, 0),
    [filteredTransactions]
  );

  const expenseBreakdown = useMemo(
    () => computeCategoryBreakdown(filteredTransactions, categories, 'expense'),
    [filteredTransactions, categories]
  );

  const expenseTrend = useMemo(
    () => computeMonthlyTrend(transactions, 'expense', 6),
    [transactions]
  );

  const handleExportPdf = () => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    try {
      const startObj = new Date(`${startDate}T00:00:00`);
      const periodLabel = `${startDate} to ${endDate}`;
      const fileMonthLabel = format(startObj, 'MMMM_yyyy');
      const totalExp = filteredTransactions
        .filter((t) => t.transactionType === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);
      const expBreakdown = computeCategoryBreakdown(
        filteredTransactions,
        categories,
        'expense'
      );

      generateMonthlyFinancialReportPdf({
        moduleType: activeModule,
        periodLabel,
        fileMonthLabel,
        transactions: filteredTransactions,
        expenseBreakdown: expBreakdown,
        incomeBreakdown,
        totalIncome,
        totalExpenses: totalExp,
        getCategoryName,
        currency: settings.currency,
      });
    } finally {
      setIsExportingPdf(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Range Filter */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#252323] tracking-tight">
            Reports & Analytics
          </h2>
          <p className="text-sm text-[#666666]">
            Independent income and expense analytics for Home Finance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={range}
            onChange={(e) => setRange(e.target.value as ReportRange)}
            className="h-10 px-3 text-sm bg-white border border-[#EAEAEA] rounded-[10px] focus:outline-none focus:border-[#252323]"
            aria-label="Report date range"
          >
            <option value="this_month">This Month</option>
            <option value="last_month">Last Month</option>
            <option value="last_3_months">Last 3 Months</option>
            <option value="last_6_months">Last 6 Months</option>
            <option value="this_year">This Year</option>
            <option value="custom">Custom Date Range</option>
          </select>

          {range === 'custom' && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="h-10 px-2.5 text-sm bg-white border border-[#EAEAEA] rounded-[10px]"
              />
              <span className="text-xs text-[#666666]">to</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="h-10 px-2.5 text-sm bg-white border border-[#EAEAEA] rounded-[10px]"
              />
            </div>
          )}
          <Button
            variant="outline"
            onClick={handleExportPdf}
            disabled={isExportingPdf}
          >
            <FileDown className="w-4 h-4" />
            {isExportingPdf ? 'Exporting...' : 'Export PDF'}
          </Button>
        </div>
      </div>

      {/* INCOME REPORTS SECTION */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <h3 className="text-base font-semibold text-[#252323]">
            Income Reports
          </h3>
          <Badge variant="income">Independent</Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Card>
            <p className="text-xs font-medium text-[#666666]">
              Total Income (Selected Period)
            </p>
            <p className="mt-2 text-2xl font-bold text-[#1E7E45]">
              {formatCurrency(totalIncome)}
            </p>
          </Card>
          <Card>
            <p className="text-xs font-medium text-[#666666]">
              Highest Income Source
            </p>
            <p className="mt-2 text-lg font-bold text-[#252323]">
              {incomeBreakdown[0]?.categoryName ?? '—'}
            </p>
            {incomeBreakdown[0] && (
              <p className="text-xs text-[#666666] mt-0.5">
                {formatCurrency(incomeBreakdown[0].amount)} (
                {incomeBreakdown[0].percentage}%)
              </p>
            )}
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <h4 className="text-sm font-semibold text-[#252323] mb-1">
              Month-to-Month Income Comparison
            </h4>
            <p className="text-xs text-[#666666] mb-4">Last 6 months</p>
            {incomeTrend.every((p) => p.total === 0) ? (
              <EmptyState
                icon={<BarChart3 className="w-5 h-5" />}
                title="No reports available for this period"
                description="Add income transactions to view monthly comparisons."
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
            <h4 className="text-sm font-semibold text-[#252323] mb-4">
              Income Source Breakdown
            </h4>
            {incomeBreakdown.length === 0 ? (
              <p className="text-sm text-[#666666] py-8 text-center">
                No income data for this period.
              </p>
            ) : (
              <div className="space-y-3">
                {incomeBreakdown.map((item) => (
                  <div key={item.categoryId}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="font-medium text-[#252323]">
                        {item.categoryName}
                      </span>
                      <span className="font-semibold text-[#252323]">
                        {formatCurrency(item.amount)} ({item.percentage}%)
                      </span>
                    </div>
                    <div className="h-2 bg-[#F5F5F5] rounded-full overflow-hidden">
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
      </section>

      {/* EXPENSE REPORTS SECTION */}
      <section className="space-y-4 pt-2">
        <div className="flex items-center gap-2">
          <h3 className="text-base font-semibold text-[#252323]">
            Expense Reports
          </h3>
          <Badge variant="neutral">Independent</Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Card>
            <p className="text-xs font-medium text-[#666666]">
              Total Expenses (Selected Period)
            </p>
            <p className="mt-2 text-2xl font-bold text-[#252323]">
              {formatCurrency(totalExpenses)}
            </p>
          </Card>
          <Card>
            <p className="text-xs font-medium text-[#666666]">
              Highest Spending Category
            </p>
            <p className="mt-2 text-lg font-bold text-[#252323]">
              {expenseBreakdown[0]?.categoryName ?? '—'}
            </p>
            {expenseBreakdown[0] && (
              <p className="text-xs text-[#666666] mt-0.5">
                {formatCurrency(expenseBreakdown[0].amount)} (
                {expenseBreakdown[0].percentage}%)
              </p>
            )}
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <h4 className="text-sm font-semibold text-[#252323] mb-1">
              Month-to-Month Expense Comparison
            </h4>
            <p className="text-xs text-[#666666] mb-4">Last 6 months</p>
            {expenseTrend.every((p) => p.total === 0) ? (
              <EmptyState
                icon={<BarChart3 className="w-5 h-5" />}
                title="No reports available for this period"
                description="Add expense transactions to view monthly comparisons."
              />
            ) : (
              <MonthlyTrendChart
                data={expenseTrend}
                color="#252323"
                label="Expenses"
              />
            )}
          </Card>

          <Card>
            <h4 className="text-sm font-semibold text-[#252323] mb-4">
              Expense Category Breakdown
            </h4>
            {expenseBreakdown.length === 0 ? (
              <p className="text-sm text-[#666666] py-8 text-center">
                No expense data for this period.
              </p>
            ) : (
              <div className="space-y-3">
                {expenseBreakdown.map((item) => (
                  <div key={item.categoryId}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="font-medium text-[#252323]">
                        {item.categoryName}
                      </span>
                      <span className="font-semibold text-[#252323]">
                        {formatCurrency(item.amount)} ({item.percentage}%)
                      </span>
                    </div>
                    <div className="h-2 bg-[#F5F5F5] rounded-full overflow-hidden">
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
      </section>
    </div>
  );
};
