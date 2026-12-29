export type ModuleType = 'home' | 'personal';
export type TransactionType = 'income' | 'expense';

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  mobileNumber?: string;
  createdAt: string;
}

export interface Transaction {
  id: string;
  userId?: string;
  moduleType: ModuleType;
  transactionType: TransactionType;
  categoryId: string;
  amount: number;
  description: string;
  transactionDate: string; // YYYY-MM-DD
  createdAt: string; // ISO string
}

export interface Category {
  id: string;
  userId?: string;
  moduleType: ModuleType;
  type: TransactionType;
  name: string;
  isDefault?: boolean;
  createdAt: string;
}

export interface UserSettings {
  profileName: string;
  profileEmail: string;
  householdName: string;
  mobileNumber?: string;
  dateOfBirth?: string;
  gender?: '' | 'male' | 'female' | 'other' | 'prefer_not_to_say';
  avatarUrl?: string;
  accountCreatedAt?: string;
  currency: 'INR';
  dateFormat: 'dd MMM yyyy' | 'dd/MM/yyyy' | 'yyyy-MM-dd';
  theme: 'light';
}

export interface CategoryBreakdown {
  categoryId: string;
  categoryName: string;
  amount: number;
  percentage: number;
  count: number;
}

export interface MonthlyTrendPoint {
  month: string; // e.g., '2026-10'
  label: string; // e.g., 'Oct 2026'
  total: number;
}

export interface DashboardSummary {
  totalIncome: number;
  previousMonthIncome: number;
  incomeChangePercent: number;
  totalExpenses: number;
  previousMonthExpenses: number;
  expenseChangePercent: number;
  topIncomeSource: CategoryBreakdown | null;
  topSpendingCategory: CategoryBreakdown | null;
  incomeBreakdown: CategoryBreakdown[];
  expenseBreakdown: CategoryBreakdown[];
}

export type ReportRange =
  | 'this_month'
  | 'last_month'
  | 'last_3_months'
  | 'last_6_months'
  | 'this_year'
  | 'custom';
