import React, { createContext, useCallback, useEffect, useState } from 'react';
import {
  DEFAULT_USER_SETTINGS,
} from '../data/defaults/homeFinanceDefaults';
import type {
  CreateCategoryInput,
  CreateTransactionInput,
  UpdateTransactionInput,
} from '../services/interfaces/financeService';
import { localFinanceService } from '../services/local/localFinanceService';
import type { Category, Transaction, UserSettings } from '../types/finance';

interface HomeFinanceContextValue {
  transactions: Transaction[];
  categories: Category[];
  settings: UserSettings;
  isLoading: boolean;
  addTransaction: (input: Omit<CreateTransactionInput, 'moduleType'>) => Transaction;
  updateTransaction: (id: string, updates: UpdateTransactionInput) => Transaction;
  deleteTransaction: (id: string) => void;
  addCategory: (input: Omit<CreateCategoryInput, 'moduleType'>) => Category;
  updateCategory: (id: string, name: string) => Category;
  deleteCategory: (id: string, reassignToCategoryId?: string) => void;
  updateSettings: (updates: Partial<UserSettings>) => void;
  deleteAllTransactions: () => void;
  resetDemoData: () => void;
  getCategoryName: (categoryId: string) => string;
}

export const HomeFinanceContext = createContext<HomeFinanceContextValue | null>(
  null
);

export const HomeFinanceProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_USER_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);

  const loadAll = useCallback(() => {
    setTransactions(localFinanceService.getTransactions('home'));
    setCategories(localFinanceService.getCategories('home'));
    setSettings(localFinanceService.getSettings());
    setIsLoading(false);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const addTransaction = useCallback(
    (input: Omit<CreateTransactionInput, 'moduleType'>) => {
      const created = localFinanceService.addTransaction({
        ...input,
        moduleType: 'home',
      });
      setTransactions(localFinanceService.getTransactions('home'));
      return created;
    },
    []
  );

  const updateTransaction = useCallback(
    (id: string, updates: UpdateTransactionInput) => {
      const updated = localFinanceService.updateTransaction(id, updates);
      setTransactions(localFinanceService.getTransactions('home'));
      return updated;
    },
    []
  );

  const deleteTransaction = useCallback((id: string) => {
    localFinanceService.deleteTransaction(id);
    setTransactions(localFinanceService.getTransactions('home'));
  }, []);

  const addCategory = useCallback(
    (input: Omit<CreateCategoryInput, 'moduleType'>) => {
      const created = localFinanceService.addCategory({
        ...input,
        moduleType: 'home',
      });
      setCategories(localFinanceService.getCategories('home'));
      return created;
    },
    []
  );

  const updateCategory = useCallback((id: string, name: string) => {
    const updated = localFinanceService.updateCategory(id, name);
    setCategories(localFinanceService.getCategories('home'));
    return updated;
  }, []);

  const deleteCategory = useCallback(
    (id: string, reassignToCategoryId?: string) => {
      if (reassignToCategoryId) {
        localFinanceService.reassignCategory(id, reassignToCategoryId);
        setTransactions(localFinanceService.getTransactions('home'));
      }
      localFinanceService.deleteCategory(id);
      setCategories(localFinanceService.getCategories('home'));
    },
    []
  );

  const updateSettings = useCallback((updates: Partial<UserSettings>) => {
    const updated = localFinanceService.updateSettings(updates);
    setSettings(updated);
  }, []);

  const deleteAllTransactions = useCallback(() => {
    localFinanceService.deleteAllTransactions();
    setTransactions([]);
  }, []);

  const resetDemoData = useCallback(() => {
    localFinanceService.resetDemoData();
    loadAll();
  }, [loadAll]);

  const getCategoryName = useCallback(
    (categoryId: string) => {
      return categories.find((c) => c.id === categoryId)?.name ?? 'Uncategorized';
    },
    [categories]
  );

  return (
    <HomeFinanceContext.Provider
      value={{
        transactions,
        categories,
        settings,
        isLoading,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        addCategory,
        updateCategory,
        deleteCategory,
        updateSettings,
        deleteAllTransactions,
        resetDemoData,
        getCategoryName,
      }}
    >
      {children}
    </HomeFinanceContext.Provider>
  );
};
