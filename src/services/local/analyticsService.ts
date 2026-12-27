import { format, parseISO, subMonths } from 'date-fns';
import type {
  Category,
  CategoryBreakdown,
  DashboardSummary,
  MonthlyTrendPoint,
  Transaction,
  TransactionType,
} from '../../types/finance';
import { formatMonthLabel, getMonthKey } from '../../utils/format';

export function computeCategoryBreakdown(
  transactions: Transaction[],
  categories: Category[],
  type: TransactionType
): CategoryBreakdown[] {
  const filtered = transactions.filter((t) => t.transactionType === type);
  const total = filtered.reduce((sum, t) => sum + t.amount, 0);

  const grouped = new Map<string, { amount: number; count: number }>();
  for (const tx of filtered) {
    const prev = grouped.get(tx.categoryId) ?? { amount: 0, count: 0 };
    grouped.set(tx.categoryId, {
      amount: prev.amount + tx.amount,
      count: prev.count + 1,
    });
  }

  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  const breakdown: CategoryBreakdown[] = [];
  for (const [categoryId, stats] of grouped.entries()) {
    breakdown.push({
      categoryId,
      categoryName: categoryMap.get(categoryId) ?? 'Uncategorized',
      amount: stats.amount,
      percentage: total > 0 ? Math.round((stats.amount / total) * 1000) / 10 : 0,
      count: stats.count,
    });
  }

  return breakdown.sort((a, b) => b.amount - a.amount);
}

export function getPreviousMonthKey(monthKey: string): string {
  const date = parseISO(`${monthKey}-01`);
  return format(subMonths(date, 1), 'yyyy-MM');
}

export function calculatePercentChange(current: number, previous: number): number {
  if (previous === 0) {
    return current > 0 ? 100 : 0;
  }
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

export function computeDashboardSummary(
  transactions: Transaction[],
  categories: Category[],
  selectedMonth: string
): DashboardSummary {
  const prevMonth = getPreviousMonthKey(selectedMonth);

  const currentMonthTxs = transactions.filter(
    (t) => getMonthKey(t.transactionDate) === selectedMonth
  );
  const prevMonthTxs = transactions.filter(
    (t) => getMonthKey(t.transactionDate) === prevMonth
  );

  // Independent Income Calculations
  const totalIncome = currentMonthTxs
    .filter((t) => t.transactionType === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const previousMonthIncome = prevMonthTxs
    .filter((t) => t.transactionType === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const incomeChangePercent = calculatePercentChange(
    totalIncome,
    previousMonthIncome
  );

  const incomeBreakdown = computeCategoryBreakdown(
    currentMonthTxs,
    categories,
    'income'
  );

  // Independent Expense Calculations
  const totalExpenses = currentMonthTxs
    .filter((t) => t.transactionType === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const previousMonthExpenses = prevMonthTxs
    .filter((t) => t.transactionType === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const expenseChangePercent = calculatePercentChange(
    totalExpenses,
    previousMonthExpenses
  );

  const expenseBreakdown = computeCategoryBreakdown(
    currentMonthTxs,
    categories,
    'expense'
  );

  return {
    totalIncome,
    previousMonthIncome,
    incomeChangePercent,
    totalExpenses,
    previousMonthExpenses,
    expenseChangePercent,
    topIncomeSource: incomeBreakdown[0] ?? null,
    topSpendingCategory: expenseBreakdown[0] ?? null,
    incomeBreakdown,
    expenseBreakdown,
  };
}

export function computeMonthlyTrend(
  transactions: Transaction[],
  type: TransactionType,
  monthsCount: number = 6,
  anchorMonth?: string
): MonthlyTrendPoint[] {
  const anchor = anchorMonth
    ? parseISO(`${anchorMonth}-01`)
    : new Date();

  const monthKeys: string[] = [];
  for (let i = monthsCount - 1; i >= 0; i--) {
    monthKeys.push(format(subMonths(anchor, i), 'yyyy-MM'));
  }

  const totals = new Map<string, number>();
  for (const key of monthKeys) {
    totals.set(key, 0);
  }

  for (const tx of transactions) {
    if (tx.transactionType !== type) continue;
    const key = getMonthKey(tx.transactionDate);
    if (totals.has(key)) {
      totals.set(key, (totals.get(key) ?? 0) + tx.amount);
    }
  }

  return monthKeys.map((month) => ({
    month,
    label: formatMonthLabel(month),
    total: totals.get(month) ?? 0,
  }));
}
