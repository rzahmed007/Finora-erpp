import {
  DEFAULT_HOME_CATEGORIES,
  DEFAULT_USER_SETTINGS,
} from '../../data/defaults/homeFinanceDefaults';
import type {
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

const STORAGE_KEYS = {
  TRANSACTIONS: 'finora_home_transactions_v1',
  CATEGORIES: 'finora_home_categories_v1',
  SETTINGS: 'finora_user_settings_v1',
  DEMO_CLEANED: 'finora_demo_cleaned_v1',
};

function ensureDemoDataCleaned(): void {
  try {
    if (localStorage.getItem(STORAGE_KEYS.DEMO_CLEANED)) return;
    const raw = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
    if (raw) {
      const parsed = JSON.parse(raw) as Transaction[];
      const cleaned = parsed.filter(
        (t) =>
          !t.id.startsWith('tx-oct-') &&
          !t.id.startsWith('tx-nov-') &&
          !t.id.startsWith('tx-dec-')
      );
      localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(cleaned));
    }
    localStorage.setItem(STORAGE_KEYS.DEMO_CLEANED, '1');
  } catch {
    // ignore storage errors
  }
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
  getTransactions(moduleType: ModuleType): Transaction[] {
    ensureDemoDataCleaned();
    const all = readStorage<Transaction[]>(STORAGE_KEYS.TRANSACTIONS, []);
    return all
      .filter((t) => t.moduleType === moduleType)
      .sort(
        (a, b) =>
          new Date(b.transactionDate).getTime() -
            new Date(a.transactionDate).getTime() ||
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  },

  addTransaction(input: CreateTransactionInput): Transaction {
    const all = readStorage<Transaction[]>(STORAGE_KEYS.TRANSACTIONS, []);
    const newTx: Transaction = {
      id: generateId('tx'),
      moduleType: input.moduleType,
      transactionType: input.transactionType,
      categoryId: input.categoryId,
      amount: input.amount,
      description: input.description.trim(),
      transactionDate: input.transactionDate,
      createdAt: new Date().toISOString(),
    };
    writeStorage(STORAGE_KEYS.TRANSACTIONS, [newTx, ...all]);
    return newTx;
  },

  updateTransaction(id: string, updates: UpdateTransactionInput): Transaction {
    const all = readStorage<Transaction[]>(STORAGE_KEYS.TRANSACTIONS, []);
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
    writeStorage(STORAGE_KEYS.TRANSACTIONS, next);
    return updatedTx;
  },

  deleteTransaction(id: string): void {
    const all = readStorage<Transaction[]>(STORAGE_KEYS.TRANSACTIONS, []);
    writeStorage(
      STORAGE_KEYS.TRANSACTIONS,
      all.filter((t) => t.id !== id)
    );
  },

  reassignCategory(fromCategoryId: string, toCategoryId: string): void {
    const all = readStorage<Transaction[]>(STORAGE_KEYS.TRANSACTIONS, []);
    const next = all.map((t) =>
      t.categoryId === fromCategoryId ? { ...t, categoryId: toCategoryId } : t
    );
    writeStorage(STORAGE_KEYS.TRANSACTIONS, next);
  },

  getCategories(moduleType: ModuleType): Category[] {
    const all = readStorage<Category[]>(
      STORAGE_KEYS.CATEGORIES,
      DEFAULT_HOME_CATEGORIES
    );
    return all.filter((c) => c.moduleType === moduleType);
  },

  addCategory(input: CreateCategoryInput): Category {
    const all = readStorage<Category[]>(
      STORAGE_KEYS.CATEGORIES,
      DEFAULT_HOME_CATEGORIES
    );
    const newCat: Category = {
      id: generateId(`cat-${input.type === 'income' ? 'inc' : 'exp'}`),
      moduleType: input.moduleType,
      type: input.type,
      name: input.name.trim(),
      isDefault: false,
      createdAt: new Date().toISOString(),
    };
    writeStorage(STORAGE_KEYS.CATEGORIES, [...all, newCat]);
    return newCat;
  },

  updateCategory(id: string, name: string): Category {
    const all = readStorage<Category[]>(
      STORAGE_KEYS.CATEGORIES,
      DEFAULT_HOME_CATEGORIES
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
    writeStorage(STORAGE_KEYS.CATEGORIES, next);
    return updated;
  },

  deleteCategory(id: string): void {
    const all = readStorage<Category[]>(
      STORAGE_KEYS.CATEGORIES,
      DEFAULT_HOME_CATEGORIES
    );
    writeStorage(
      STORAGE_KEYS.CATEGORIES,
      all.filter((c) => c.id !== id)
    );
  },

  getSettings(): UserSettings {
    return readStorage<UserSettings>(
      STORAGE_KEYS.SETTINGS,
      DEFAULT_USER_SETTINGS
    );
  },

  updateSettings(settings: Partial<UserSettings>): UserSettings {
    const current = this.getSettings();
    const next = { ...current, ...settings };
    writeStorage(STORAGE_KEYS.SETTINGS, next);
    return next;
  },

  deleteAllTransactions(): void {
    writeStorage(STORAGE_KEYS.TRANSACTIONS, []);
  },

  resetDemoData(): void {
    writeStorage(STORAGE_KEYS.TRANSACTIONS, []);
    writeStorage(STORAGE_KEYS.CATEGORIES, DEFAULT_HOME_CATEGORIES);
    writeStorage(STORAGE_KEYS.SETTINGS, DEFAULT_USER_SETTINGS);
  },
};
