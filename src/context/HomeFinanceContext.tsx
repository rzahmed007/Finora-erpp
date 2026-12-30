import React, {
  createContext,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { DEFAULT_USER_SETTINGS } from '../data/defaults/homeFinanceDefaults';
import { useAuth } from '../hooks/useAuth';
import { homeUsersService } from '../services/supabase/homeUsersService';
import type {
  CreateHomeUserInput,
  HomeUser,
  HomeUserStatus,
} from '../types/homeUsers';
import type {
  CreateCategoryInput,
  CreateTransactionInput,
  UpdateTransactionInput,
} from '../services/interfaces/financeService';
import { supabaseFinanceService } from '../services/supabase/supabaseFinanceService';
import type {
  Category,
  ModuleType,
  Transaction,
  UserSettings,
} from '../types/finance';

interface HomeFinanceContextValue {
  activeModule: ModuleType;
  setActiveModule: (module: ModuleType) => void;
  moduleAccess: ModuleType[];
  hasPersonalAccess: boolean;
  moduleAccessLoading: boolean;
  refreshModuleAccess: () => Promise<void>;
  transactions: Transaction[];
  categories: Category[];
  settings: UserSettings;
  isLoading: boolean;
  error: string | null;
  isHomeUser: boolean;
  homeOwnerId: string | null;
  homeUsers: HomeUser[];
  createHomeUser: (input: CreateHomeUserInput) => Promise<HomeUser>;
  toggleHomeUserStatus: (id: string, status: HomeUserStatus) => Promise<void>;
  refreshData: () => Promise<void>;
  addTransaction: (
    input: Omit<CreateTransactionInput, 'moduleType'>
  ) => Promise<Transaction>;
  updateTransaction: (
    id: string,
    updates: UpdateTransactionInput
  ) => Promise<Transaction>;
  deleteTransaction: (id: string) => Promise<void>;
  addCategory: (
    input: Omit<CreateCategoryInput, 'moduleType'>
  ) => Promise<Category>;
  updateCategory: (id: string, name: string) => Promise<Category>;
  deleteCategory: (id: string, reassignToCategoryId?: string) => Promise<void>;
  updateSettings: (updates: Partial<UserSettings>) => Promise<UserSettings>;
  uploadAvatar: (file: File) => Promise<string>;
  deleteAllTransactions: () => Promise<void>;
  clearModuleData: (moduleType?: ModuleType) => Promise<{
    success: boolean;
    module: ModuleType;
    transactions_deleted: number;
    categories_deleted: number;
  }>;
  resetDemoData: () => Promise<void>;
  getCategoryName: (categoryId: string) => string;
}

export const HomeFinanceContext = createContext<HomeFinanceContextValue | null>(
  null
);

export const HomeFinanceProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { user, isAuthenticated } = useAuth();

  const [activeModule, setActiveModuleState] = useState<ModuleType>(() => {
    const saved = localStorage.getItem('finora_active_module_v1');
    return saved === 'personal' ? 'personal' : 'home';
  });

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_USER_SETTINGS);
  const [moduleAccess, setModuleAccess] = useState<ModuleType[]>(['home']);
  const [moduleAccessLoading, setModuleAccessLoading] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isHomeUser, setIsHomeUser] = useState(false);
  const [homeOwnerId, setHomeOwnerId] = useState<string | null>(null);
  const [homeUsers, setHomeUsers] = useState<HomeUser[]>([]);

  // In-memory cache keyed by `${userId}:${moduleType}` to prevent cross-user leakage
  const moduleCacheRef = useRef<
    Map<string, { transactions: Transaction[]; categories: Category[] }>
  >(new Map());
  const settingsCacheRef = useRef<Map<string, UserSettings>>(new Map());
  const prevUserIdRef = useRef<string | undefined>(undefined);

  const hasPersonalAccess = moduleAccess.includes('personal');

  // Clear caches when user logs out or switches accounts
  useEffect(() => {
    const currentUserId = user?.id;
    if (prevUserIdRef.current && prevUserIdRef.current !== currentUserId) {
      moduleCacheRef.current.clear();
      settingsCacheRef.current.clear();
    }
    if (!isAuthenticated) {
      moduleCacheRef.current.clear();
      settingsCacheRef.current.clear();
    }
    prevUserIdRef.current = currentUserId;
  }, [user?.id, isAuthenticated]);

  const setActiveModule = useCallback(
    (module: ModuleType) => {
      if (module === 'personal' && !moduleAccess.includes('personal')) {
        return;
      }
      localStorage.setItem('finora_active_module_v1', module);
      setActiveModuleState(module);
    },
    [moduleAccess]
  );

  const refreshModuleAccess = useCallback(async () => {
    if (!isAuthenticated || !user) {
      setModuleAccess(['home']);
      setModuleAccessLoading(false);
      return;
    }
    setModuleAccessLoading(true);
    try {
      const access = await supabaseFinanceService.getModuleAccess();
      setModuleAccess(access);
      if (activeModule === 'personal' && !access.includes('personal')) {
        if (user?.id) {
          moduleCacheRef.current.delete(`${user.id}:personal`);
        }
        localStorage.setItem('finora_active_module_v1', 'home');
        setActiveModuleState('home');
      }
    } catch {
      setModuleAccess(['home']);
    } finally {
      setModuleAccessLoading(false);
    }
  }, [isAuthenticated, user, activeModule]);

  useEffect(() => {
    refreshModuleAccess();
  }, [refreshModuleAccess]);

  useEffect(() => {
    const onFocus = () => {
      refreshModuleAccess();
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [refreshModuleAccess]);

  const loadAll = useCallback(async () => {
    if (!isAuthenticated || !user) {
      setTransactions([]);
      setCategories([]);
      setSettings(DEFAULT_USER_SETTINGS);
      setIsLoading(false);
      return;
    }

    const cacheKey = `${user.id}:${activeModule}`;
    const cachedModule = moduleCacheRef.current.get(cacheKey);
    const cachedSettings = settingsCacheRef.current.get(user.id);

    if (cachedModule) {
      setTransactions(cachedModule.transactions);
      setCategories(cachedModule.categories);
      if (cachedSettings) {
        setSettings(cachedSettings);
      }
      setIsLoading(false);
    } else {
      setIsLoading(true);
    }

    setError(null);
    try {
      const membership = await homeUsersService
        .getMembershipForUser(user.id)
        .catch(() => null);
      const memberMode = Boolean(membership);
      setIsHomeUser(memberMode);
      setHomeOwnerId(membership ? membership.ownerId : user.id);

      const [txs, cats, userSettings, usersList] = await Promise.all([
        supabaseFinanceService.getTransactions(activeModule),
        supabaseFinanceService.getCategories(activeModule),
        cachedSettings
          ? Promise.resolve(cachedSettings)
          : supabaseFinanceService.getSettings(user),
        !memberMode
          ? homeUsersService.getHomeUsers(user.id).catch(() => [])
          : Promise.resolve([]),
      ]);
      setHomeUsers(usersList);
      moduleCacheRef.current.set(cacheKey, {
        transactions: txs,
        categories: cats,
      });
      settingsCacheRef.current.set(user.id, userSettings);
      setTransactions(txs);
      setCategories(cats);
      setSettings(userSettings);
    } catch (err) {
      if (!cachedModule) {
        setError(
          err instanceof Error ? err.message : 'Failed to load financial data.'
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, [activeModule, isAuthenticated, user]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const addTransaction = useCallback(
    async (input: Omit<CreateTransactionInput, 'moduleType'>) => {
      const created = await supabaseFinanceService.addTransaction({
        ...input,
        moduleType: activeModule,
        ownerId: isHomeUser && homeOwnerId ? homeOwnerId : undefined,
        createdByName: input.createdByName || user?.fullName || 'User',
      });
      const updatedList = await supabaseFinanceService.getTransactions(
        activeModule
      );
      setTransactions(updatedList);
      return created;
    },
    [activeModule]
  );

  const updateTransaction = useCallback(
    async (id: string, updates: UpdateTransactionInput) => {
      const updated = await supabaseFinanceService.updateTransaction(
        id,
        updates
      );
      const updatedList = await supabaseFinanceService.getTransactions(
        activeModule
      );
      setTransactions(updatedList);
      return updated;
    },
    [activeModule]
  );

  const deleteTransaction = useCallback(
    async (id: string) => {
      await supabaseFinanceService.deleteTransaction(id);
      const updatedList = await supabaseFinanceService.getTransactions(
        activeModule
      );
      setTransactions(updatedList);
    },
    [activeModule]
  );

  const addCategory = useCallback(
    async (input: Omit<CreateCategoryInput, 'moduleType'>) => {
      const created = await supabaseFinanceService.addCategory({
        ...input,
        moduleType: activeModule,
      });
      const updatedCats = await supabaseFinanceService.getCategories(
        activeModule
      );
      setCategories(updatedCats);
      return created;
    },
    [activeModule]
  );

  const updateCategory = useCallback(
    async (id: string, name: string) => {
      const updated = await supabaseFinanceService.updateCategory(id, name);
      const updatedCats = await supabaseFinanceService.getCategories(
        activeModule
      );
      setCategories(updatedCats);
      return updated;
    },
    [activeModule]
  );

  const deleteCategory = useCallback(
    async (id: string, reassignToCategoryId?: string) => {
      if (reassignToCategoryId) {
        await supabaseFinanceService.reassignCategory(id, reassignToCategoryId);
        const updatedTxs = await supabaseFinanceService.getTransactions(
          activeModule
        );
        setTransactions(updatedTxs);
      }
      await supabaseFinanceService.deleteCategory(id);
      const updatedCats = await supabaseFinanceService.getCategories(
        activeModule
      );
      setCategories(updatedCats);
    },
    [activeModule]
  );

  const updateSettings = useCallback(
    async (updates: Partial<UserSettings>) => {
      const updated = await supabaseFinanceService.updateSettings(updates);
      setSettings(updated);
      return updated;
    },
    []
  );

  const uploadAvatar = useCallback(async (file: File) => {
    const publicUrl = await supabaseFinanceService.uploadAvatar(file);
    setSettings((prev) => ({ ...prev, avatarUrl: publicUrl }));
    return publicUrl;
  }, []);

  const deleteAllTransactions = useCallback(async () => {
    await supabaseFinanceService.deleteAllTransactions(activeModule);
    setTransactions([]);
  }, [activeModule]);

  const clearModuleData = useCallback(
    async (targetModule: ModuleType = activeModule) => {
      const result = await supabaseFinanceService.clearModuleData(targetModule);
      if (user?.id) {
        moduleCacheRef.current.delete(`${user.id}:${targetModule}`);
      }
      if (targetModule === activeModule) {
        setTransactions([]);
        setCategories([]);
        await loadAll();
      }
      return result;
    },
    [activeModule, user?.id, loadAll]
  );

  const resetDemoData = useCallback(async () => {
    await loadAll();
  }, [loadAll]);

  const getCategoryName = useCallback(
    (categoryId: string) => {
      return (
        categories.find((c) => c.id === categoryId)?.name ?? 'Uncategorized'
      );
    },
    [categories]
  );

  const createHomeUser = useCallback(
    async (input: CreateHomeUserInput) => {
      const created = await homeUsersService.createHomeUser(input);
      setHomeUsers((prev) => [created, ...prev]);
      return created;
    },
    []
  );

  const toggleHomeUserStatus = useCallback(
    async (id: string, status: HomeUserStatus) => {
      const updated = await homeUsersService.updateHomeUserStatus(id, status);
      setHomeUsers((prev) => prev.map((u) => (u.id === id ? updated : u)));
    },
    []
  );

  return (
    <HomeFinanceContext.Provider
      value={{
        activeModule,
        setActiveModule,
        moduleAccess,
        hasPersonalAccess,
        moduleAccessLoading,
        refreshModuleAccess,
        transactions,
        categories,
        settings,
        isLoading,
        error,
        isHomeUser,
        homeOwnerId,
        homeUsers,
        createHomeUser,
        toggleHomeUserStatus,
        refreshData: loadAll,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        addCategory,
        updateCategory,
        deleteCategory,
        updateSettings,
        uploadAvatar,
        deleteAllTransactions,
        clearModuleData,
        resetDemoData,
        getCategoryName,
      }}
    >
      {children}
    </HomeFinanceContext.Provider>
  );
};
