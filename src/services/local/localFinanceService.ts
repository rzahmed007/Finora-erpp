import {
  DEFAULT_HOME_CATEGORIES,
  DEFAULT_USER_SETTINGS,
} from '../../data/defaults/homeFinanceDefaults';
import { DEFAULT_PERSONAL_CATEGORIES } from '../../data/defaults/personalFinanceDefaults';
import type {
  AuthUser,
  Category,
  ModuleType,
  Transaction,
  UserSettings,
} from '../../types/finance';
import type {
  CreateCategoryInput,
  CreateTransactionInput,
  IFinanceService,
  UpdateTransactionInput,
} from '../interfaces/financeService';

const ALL_DEFAULT_CATEGORIES: Category[] = [
  ...DEFAULT_HOME_CATEGORIES,
  ...DEFAULT_PERSONAL_CATEGORIES,
];

function getKeys(userId: string = 'default') {
  return {
    TRANSACTIONS: `finora_transactions_${userId}_v1`,
    CATEGORIES: `finora_categories_${userId}_v1`,
    SETTINGS: `finora_settings_${userId}_v1`,
  };
}

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export const localFinanceService: IFinanceService = {
  getTransactions(moduleType: ModuleType, userId?: string): Transaction[] {
    const keys = getKeys(userId);
    const all = readStorage<Transaction[]>(keys.TRANSACTIONS, []);
    return all
      .filter((t) => t.moduleType === moduleType)
      .sort(
        (a, b) =>
          new Date(b.transactionDate).getTime() -
            new Date(a.transactionDate).getTime() ||
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  },

  addTransaction(
    input: CreateTransactionInput,
    userId?: string
  ): Transaction {
    const keys = getKeys(userId);
    const all = readStorage<Transaction[]>(keys.TRANSACTIONS, []);
    const newTx: Transaction = {
      id: generateId('tx'),
      userId: userId ?? 'default',
      moduleType: input.moduleType,
      transactionType: input.transactionType,
      categoryId: input.categoryId,
      amount: input.amount,
      description: input.description.trim(),
      transactionDate: input.transactionDate,
      createdAt: new Date().toISOString(),
    };
    writeStorage(keys.TRANSACTIONS, [newTx, ...all]);
    return newTx;
  },

  updateTransaction(
    id: string,
    updates: UpdateTransactionInput,
    userId?: string
  ): Transaction {
    const keys = getKeys(userId);
    const all = readStorage<Transaction[]>(keys.TRANSACTIONS, []);
    let updatedTx: Transaction | null = null;
    const next = all.map((t) => {
      if (t.id !== id) return t;
      updatedTx = {
        ...t,
        ...updates,
        description:
          updates.description !== undefined
            ? updates.description.trim()
            : t.description,
      };
      return updatedTx;
    });
    if (!updatedTx) {
      throw new Error(`Transaction ${id} not found`);
    }
    writeStorage(keys.TRANSACTIONS, next);
    return updatedTx;
  },

  deleteTransaction(id: string, userId?: string): void {
    const keys = getKeys(userId);
    const all = readStorage<Transaction[]>(keys.TRANSACTIONS, []);
    writeStorage(
      keys.TRANSACTIONS,
      all.filter((t) => t.id !== id)
    );
  },

  reassignCategory(
    fromCategoryId: string,
    toCategoryId: string,
    userId?: string
  ): void {
    const keys = getKeys(userId);
    const all = readStorage<Transaction[]>(keys.TRANSACTIONS, []);
    const next = all.map((t) =>
      t.categoryId === fromCategoryId ? { ...t, categoryId: toCategoryId } : t
    );
    writeStorage(keys.TRANSACTIONS, next);
  },

  getCategories(moduleType: ModuleType, userId?: string): Category[] {
    const keys = getKeys(userId);
    const all = readStorage<Category[]>(
      keys.CATEGORIES,
      ALL_DEFAULT_CATEGORIES
    );
    return all.filter((c) => c.moduleType === moduleType);
  },

  addCategory(input: CreateCategoryInput, userId?: string): Category {
    const keys = getKeys(userId);
    const all = readStorage<Category[]>(
      keys.CATEGORIES,
      ALL_DEFAULT_CATEGORIES
    );
    const newCat: Category = {
      id: generateId(`cat-${input.moduleType}-${input.type === 'income' ? 'inc' : 'exp'}`),
      userId: userId ?? 'default',
      moduleType: input.moduleType,
      type: input.type,
      name: input.name.trim(),
      isDefault: false,
      createdAt: new Date().toISOString(),
    };
    writeStorage(keys.CATEGORIES, [...all, newCat]);
    return newCat;
  },

  updateCategory(id: string, name: string, userId?: string): Category {
    const keys = getKeys(userId);
    const all = readStorage<Category[]>(
      keys.CATEGORIES,
      ALL_DEFAULT_CATEGORIES
    );
    let updated: Category | null = null;
    const next = all.map((c) => {
      if (c.id !== id) return c;
      updated = { ...c, name: name.trim() };
      return updated;
    });
    if (!updated) {
      throw new Error(`Category ${id} not found`);
    }
    writeStorage(keys.CATEGORIES, next);
    return updated;
  },

  deleteCategory(id: string, userId?: string): void {
    const keys = getKeys(userId);
    const all = readStorage<Category[]>(
      keys.CATEGORIES,
      ALL_DEFAULT_CATEGORIES
    );
    writeStorage(
      keys.CATEGORIES,
      all.filter((c) => c.id !== id)
    );
  },

  getSettings(user?: AuthUser | null): UserSettings {
    const keys = getKeys(user?.id);
    const fallback: UserSettings = {
      ...DEFAULT_USER_SETTINGS,
      profileName: user?.fullName || DEFAULT_USER_SETTINGS.profileName,
      profileEmail: user?.email || DEFAULT_USER_SETTINGS.profileEmail,
      mobileNumber: user?.mobileNumber || '',
      accountCreatedAt:
        user?.createdAt || DEFAULT_USER_SETTINGS.accountCreatedAt,
    };
    return readStorage<UserSettings>(keys.SETTINGS, fallback);
  },

  updateSettings(
    settings: Partial<UserSettings>,
    userId?: string
  ): UserSettings {
    const keys = getKeys(userId);
    const current = readStorage<UserSettings>(
      keys.SETTINGS,
      DEFAULT_USER_SETTINGS
    );
    const next = { ...current, ...settings };
    writeStorage(keys.SETTINGS, next);
    return next;
  },

  deleteAllTransactions(moduleType?: ModuleType, userId?: string): void {
    const keys = getKeys(userId);
    if (!moduleType) {
      writeStorage(keys.TRANSACTIONS, []);
      return;
    }
    const all = readStorage<Transaction[]>(keys.TRANSACTIONS, []);
    writeStorage(
      keys.TRANSACTIONS,
      all.filter((t) => t.moduleType !== moduleType)
    );
  },

  resetDemoData(user?: AuthUser | null): void {
    const keys = getKeys(user?.id);
    writeStorage(keys.TRANSACTIONS, []);
    writeStorage(keys.CATEGORIES, ALL_DEFAULT_CATEGORIES);
    writeStorage(keys.SETTINGS, {
      ...DEFAULT_USER_SETTINGS,
      profileName: user?.fullName || DEFAULT_USER_SETTINGS.profileName,
      profileEmail: user?.email || DEFAULT_USER_SETTINGS.profileEmail,
      mobileNumber: user?.mobileNumber || '',
      accountCreatedAt:
        user?.createdAt || DEFAULT_USER_SETTINGS.accountCreatedAt,
    });
  },
};
