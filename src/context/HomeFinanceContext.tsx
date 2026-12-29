import React, { createContext, useCallback, useEffect, useState } from 'react';
import { DEFAULT_USER_SETTINGS } from '../data/defaults/homeFinanceDefaults';
import { useAuth } from '../hooks/useAuth';
import type {
  CreateCategoryInput,
  CreateTransactionInput,
  UpdateTransactionInput,
} from '../services/interfaces/financeService';
import { localFinanceService } from '../services/local/localFinanceService';
import type {
  Category,
  ModuleType,
  Transaction,
  UserSettings,
} from '../types/finance';

interface HomeFinanceContextValue {
  activeModule: ModuleType;
  setActiveModule: (module: ModuleType) => void;
  transactions: Transaction[];
  categories: Category[];
  settings: UserSettings;
  isLoading: boolean;
  addTransaction: (
    input: Omit<CreateTransactionInput, 'moduleType'>
  ) => Transaction;
  updateTransaction: (
    id: string,
    updates: UpdateTransactionInput
  ) => Transaction;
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
  const { user } = useAuth();
  const userId = user?.id;

  const [activeModule, setActiveModuleState] = useState<ModuleType>(() => {
    const saved = localStorage.getItem('finora_active_module_v1');
    return saved === 'personal' ? 'personal' : 'home';
  });

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_USER_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);

  const setActiveModule = useCallback((module: ModuleType) => {
    localStorage.setItem('finora_active_module_v1', module);
    setActiveModuleState(module);
  }, []);

  const loadAll = useCallback(() => {
    setTransactions(localFinanceService.getTransactions(activeModule, userId));
    setCategories(localFinanceService.getCategories(activeModule, userId));
    setSettings(localFinanceService.getSettings(user));
    setIsLoading(false);
  }, [activeModule, userId, user]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const addTransaction = useCallback(
    (input: Omit<CreateTransactionInput, 'moduleType'>) => {
      const created = localFinanceService.addTransaction(
        {
          ...input,
          moduleType: activeModule,
        },
        userId
      );
      setTransactions(localFinanceService.getTransactions(activeModule, userId));
      return created;
    },
    [activeModule, userId]
  );

  const updateTransaction = useCallback(
    (id: string, updates: UpdateTransactionInput) => {
      const updated = localFinanceService.updateTransaction(
        id,
        updates,
        userId
      );
      setTransactions(localFinanceService.getTransactions(activeModule, userId));
      return updated;
    },
    [activeModule, userId]
  );

  const deleteTransaction = useCallback(
    (id: string) => {
      localFinanceService.deleteTransaction(id, userId);
      setTransactions(localFinanceService.getTransactions(activeModule, userId));
    },
    [activeModule, userId]
  );

  const addCategory = useCallback(
    (input: Omit<CreateCategoryInput, 'moduleType'>) => {
      const created = localFinanceService.addCategory(
        {
          ...input,
          moduleType: activeModule,
        },
        userId
      );
      setCategories(localFinanceService.getCategories(activeModule, userId));
      return created;
    },
    [activeModule, userId]
  );

  const updateCategory = useCallback(
    (id: string, name: string) => {
      const updated = localFinanceService.updateCategory(id, name, userId);
      setCategories(localFinanceService.getCategories(activeModule, userId));
      return updated;
    },
    [activeModule, userId]
  );

  const deleteCategory = useCallback(
    (id: string, reassignToCategoryId?: string) => {
      if (reassignToCategoryId) {
        localFinanceService.reassignCategory(id, reassignToCategoryId, userId);
        setTransactions(
          localFinanceService.getTransactions(activeModule, userId)
        );
      }
      localFinanceService.deleteCategory(id, userId);
      setCategories(localFinanceService.getCategories(activeModule, userId));
    },
    [activeModule, userId]
  );

  const updateSettings = useCallback(
    (updates: Partial<UserSettings>) => {
      const updated = localFinanceService.updateSettings(updates, userId);
      setSettings(updated);
    },
    [userId]
  );

  const deleteAllTransactions = useCallback(() => {
    localFinanceService.deleteAllTransactions(activeModule, userId);
    setTransactions([]);
  }, [activeModule, userId]);

  const resetDemoData = useCallback(() => {
    localFinanceService.resetDemoData(user);
    loadAll();
  }, [user, loadAll]);

  const getCategoryName = useCallback(
    (categoryId: string) => {
      return (
        categories.find((c) => c.id === categoryId)?.name ?? 'Uncategorized'
      );
    },
    [categories]
  );

  return (
    <HomeFinanceContext.Provider
      value={{
        activeModule,
        setActiveModule,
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
