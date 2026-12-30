import type {
  AuthUser,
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
  title?: string;
  amount: number;
  description: string;
  transactionDate: string;
  ownerId?: string;
  createdByName?: string;
}

export interface UpdateTransactionInput {
  categoryId?: string;
  title?: string;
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
  getTransactions(moduleType: ModuleType, userId?: string): Transaction[];
  addTransaction(
    input: CreateTransactionInput,
    userId?: string
  ): Transaction;
  updateTransaction(
    id: string,
    updates: UpdateTransactionInput,
    userId?: string
  ): Transaction;
  deleteTransaction(id: string, userId?: string): void;
  reassignCategory(
    fromCategoryId: string,
    toCategoryId: string,
    userId?: string
  ): void;

  getCategories(moduleType: ModuleType, userId?: string): Category[];
  addCategory(input: CreateCategoryInput, userId?: string): Category;
  updateCategory(id: string, name: string, userId?: string): Category;
  deleteCategory(id: string, userId?: string): void;

  getSettings(user?: AuthUser | null): UserSettings;
  updateSettings(
    settings: Partial<UserSettings>,
    userId?: string
  ): UserSettings;
  deleteAllTransactions(moduleType?: ModuleType, userId?: string): void;
  resetDemoData(user?: AuthUser | null): void;
}
