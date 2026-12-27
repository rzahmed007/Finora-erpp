import type {
  Category,
  ModuleType,
  Transaction,
  TransactionType,
  UserSettings,
} from '../../types/finance';

export interface CreateTransactionInput {
  moduleType: ModuleType;
  transactionType: TransactionType;
  categoryId: string;
  amount: number;
  description: string;
  transactionDate: string;
}

export interface UpdateTransactionInput {
  categoryId?: string;
  amount?: number;
  description?: string;
  transactionDate?: string;
}

export interface CreateCategoryInput {
  moduleType: ModuleType;
  type: TransactionType;
  name: string;
}

export interface IFinanceService {
  getTransactions(moduleType: ModuleType): Transaction[];
  addTransaction(input: CreateTransactionInput): Transaction;
  updateTransaction(id: string, updates: UpdateTransactionInput): Transaction;
  deleteTransaction(id: string): void;
  reassignCategory(fromCategoryId: string, toCategoryId: string): void;

  getCategories(moduleType: ModuleType): Category[];
  addCategory(input: CreateCategoryInput): Category;
  updateCategory(id: string, name: string): Category;
  deleteCategory(id: string): void;

  getSettings(): UserSettings;
  updateSettings(settings: Partial<UserSettings>): UserSettings;
  deleteAllTransactions(): void;
  resetDemoData(): void;
}
