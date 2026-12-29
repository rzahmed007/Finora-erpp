import { DEFAULT_USER_SETTINGS } from '../../data/defaults/homeFinanceDefaults';
import { assertSupabaseConfigured, supabase } from '../../lib/supabase';
import type {
  AuthUser,
  Category,
  ModuleType,
  Transaction,
  TransactionType,
  UserSettings,
} from '../../types/finance';
import type {
  CreateCategoryInput,
  CreateTransactionInput,
  UpdateTransactionInput,
} from '../interfaces/financeService';

interface DbTransactionRow {
  id: string;
  user_id: string;
  module_type: ModuleType;
  transaction_type: TransactionType;
  category_id: string;
  amount: number | string;
  description: string;
  transaction_date: string;
  created_at: string;
}

interface DbCategoryRow {
  id: string;
  user_id: string;
  module_type: ModuleType;
  category_type: TransactionType;
  name: string;
  created_at: string;
}

function mapTransaction(row: DbTransactionRow): Transaction {
  return {
    id: row.id,
    userId: row.user_id,
    moduleType: row.module_type,
    transactionType: row.transaction_type,
    categoryId: row.category_id,
    amount: Number(row.amount),
    description: row.description || '',
    transactionDate: row.transaction_date,
    createdAt: row.created_at,
  };
}

function mapCategory(row: DbCategoryRow): Category {
  return {
    id: row.id,
    userId: row.user_id,
    moduleType: row.module_type,
    type: row.category_type,
    name: row.name,
    createdAt: row.created_at,
  };
}

async function requireUserId(): Promise<string> {
  assertSupabaseConfigured();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) {
    throw new Error('You must be signed in to perform this action.');
  }
  return user.id;
}

export const supabaseFinanceService = {
  async getTransactions(moduleType: ModuleType): Promise<Transaction[]> {
    const userId = await requireUserId();
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', userId)
      .eq('module_type', moduleType)
      .order('transaction_date', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return (data as DbTransactionRow[]).map(mapTransaction);
  },

  async addTransaction(input: CreateTransactionInput): Promise<Transaction> {
    const userId = await requireUserId();
    if (!Number.isFinite(input.amount) || input.amount <= 0) {
      throw new Error('Transaction amount must be greater than zero.');
    }

    const { data, error } = await supabase
      .from('transactions')
      .insert({
        user_id: userId,
        module_type: input.moduleType,
        transaction_type: input.transactionType,
        category_id: input.categoryId,
        amount: input.amount,
        description: input.description.trim(),
        transaction_date: input.transactionDate,
      })
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    return mapTransaction(data as DbTransactionRow);
  },

  async updateTransaction(
    id: string,
    updates: UpdateTransactionInput
  ): Promise<Transaction> {
    const userId = await requireUserId();
    if (
      updates.amount !== undefined &&
      (!Number.isFinite(updates.amount) || updates.amount <= 0)
    ) {
      throw new Error('Transaction amount must be greater than zero.');
    }

    const payload: Record<string, unknown> = {};
    if (updates.categoryId !== undefined) payload.category_id = updates.categoryId;
    if (updates.amount !== undefined) payload.amount = updates.amount;
    if (updates.description !== undefined)
      payload.description = updates.description.trim();
    if (updates.transactionDate !== undefined)
      payload.transaction_date = updates.transactionDate;

    const { data, error } = await supabase
      .from('transactions')
      .update(payload)
      .eq('id', id)
      .eq('user_id', userId)
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    return mapTransaction(data as DbTransactionRow);
  },

  async deleteTransaction(id: string): Promise<void> {
    const userId = await requireUserId();
    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) throw new Error(error.message);
  },

  async reassignCategory(
    fromCategoryId: string,
    toCategoryId: string
  ): Promise<void> {
    const userId = await requireUserId();
    const { error } = await supabase
      .from('transactions')
      .update({ category_id: toCategoryId })
      .eq('user_id', userId)
      .eq('category_id', fromCategoryId);

    if (error) throw new Error(error.message);
  },

  async getCategories(moduleType: ModuleType): Promise<Category[]> {
    const userId = await requireUserId();
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .eq('user_id', userId)
      .eq('module_type', moduleType)
      .order('created_at', { ascending: true });

    if (error) throw new Error(error.message);

    // Ensure default categories exist if user has none yet
    if (!data || data.length === 0) {
      await supabase.rpc('initialize_default_categories', {
        target_user_id: userId,
      });
      const { data: retryData, error: retryError } = await supabase
        .from('categories')
        .select('*')
        .eq('user_id', userId)
        .eq('module_type', moduleType)
        .order('created_at', { ascending: true });

      if (retryError) throw new Error(retryError.message);
      return (retryData as DbCategoryRow[]).map(mapCategory);
    }

    return (data as DbCategoryRow[]).map(mapCategory);
  },

  async addCategory(input: CreateCategoryInput): Promise<Category> {
    const userId = await requireUserId();
    const trimmed = input.name.trim();
    if (!trimmed) {
      throw new Error('Category name cannot be empty.');
    }

    const { data, error } = await supabase
      .from('categories')
      .insert({
        user_id: userId,
        module_type: input.moduleType,
        category_type: input.type,
        name: trimmed,
      })
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error('A category with this name already exists.');
      }
      throw new Error(error.message);
    }
    return mapCategory(data as DbCategoryRow);
  },

  async updateCategory(id: string, name: string): Promise<Category> {
    const userId = await requireUserId();
    const trimmed = name.trim();
    if (!trimmed) {
      throw new Error('Category name cannot be empty.');
    }

    const { data, error } = await supabase
      .from('categories')
      .update({ name: trimmed })
      .eq('id', id)
      .eq('user_id', userId)
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error('A category with this name already exists.');
      }
      throw new Error(error.message);
    }
    return mapCategory(data as DbCategoryRow);
  },

  async deleteCategory(id: string): Promise<void> {
    const userId = await requireUserId();
    const { error } = await supabase
      .from('categories')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) throw new Error(error.message);
  },

  async getSettings(user?: AuthUser | null): Promise<UserSettings> {
    if (!user) return DEFAULT_USER_SETTINGS;
    const userId = await requireUserId();

    const [{ data: profile }, { data: userSettings }] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
      supabase
        .from('user_settings')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle(),
    ]);

    return {
      ...DEFAULT_USER_SETTINGS,
      profileName: profile?.full_name || user.fullName || 'Finora User',
      profileEmail: profile?.email || user.email || '',
      mobileNumber: profile?.mobile_number || user.mobileNumber || '',
      avatarUrl: profile?.avatar_url || undefined,
      accountCreatedAt: profile?.created_at || user.createdAt,
      currency: (userSettings?.currency as 'INR') || 'INR',
      dateFormat:
        (userSettings?.date_format as UserSettings['dateFormat']) ||
        'dd MMM yyyy',
      theme: (userSettings?.theme as 'light') || 'light',
    };
  },

  async updateSettings(
    updates: Partial<UserSettings>
  ): Promise<UserSettings> {
    const userId = await requireUserId();

    const profileUpdates: Record<string, unknown> = {};
    if (updates.profileName !== undefined)
      profileUpdates.full_name = updates.profileName.trim();
    if (updates.mobileNumber !== undefined)
      profileUpdates.mobile_number = updates.mobileNumber.trim() || null;
    if (updates.avatarUrl !== undefined)
      profileUpdates.avatar_url = updates.avatarUrl || null;

    if (Object.keys(profileUpdates).length > 0) {
      const { error: profileError } = await supabase
        .from('profiles')
        .update(profileUpdates)
        .eq('id', userId);
      if (profileError) throw new Error(profileError.message);
    }

    const settingsUpdates: Record<string, unknown> = {};
    if (updates.currency !== undefined)
      settingsUpdates.currency = updates.currency;
    if (updates.dateFormat !== undefined)
      settingsUpdates.date_format = updates.dateFormat;
    if (updates.theme !== undefined) settingsUpdates.theme = updates.theme;

    if (Object.keys(settingsUpdates).length > 0) {
      const { error: settingsError } = await supabase
        .from('user_settings')
        .update(settingsUpdates)
        .eq('user_id', userId);
      if (settingsError) throw new Error(settingsError.message);
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    return this.getSettings(
      user
        ? {
            id: user.id,
            fullName:
              updates.profileName ||
              (user.user_metadata?.full_name as string) ||
              '',
            email: user.email || '',
            createdAt: user.created_at,
          }
        : null
    );
  },

  async uploadAvatar(file: File): Promise<string> {
    const userId = await requireUserId();
    const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
    const filePath = `${userId}/avatar-${Date.now()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(filePath, file, { upsert: true });

    if (uploadError) {
      throw new Error(uploadError.message);
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from('avatars').getPublicUrl(filePath);

    await this.updateSettings({ avatarUrl: publicUrl });
    return publicUrl;
  },

  async deleteAllTransactions(moduleType: ModuleType): Promise<void> {
    const userId = await requireUserId();
    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('user_id', userId)
      .eq('module_type', moduleType);

    if (error) throw new Error(error.message);
  },

  async getModuleAccess(): Promise<ModuleType[]> {
    const userId = await requireUserId();
    const { data, error } = await supabase
      .from('user_module_access')
      .select('module_type')
      .eq('user_id', userId);

    if (error) throw new Error(error.message);
    const modules = (data || []).map((row) => row.module_type as ModuleType);
    return modules.length > 0 ? modules : ['home'];
  },

  async clearModuleData(moduleType: ModuleType): Promise<{
    success: boolean;
    module: ModuleType;
    transactions_deleted: number;
    categories_deleted: number;
  }> {
    await requireUserId();
    const { data, error } = await supabase.rpc('clear_module_data', {
      p_module_type: moduleType,
    });

    if (error) {
      throw new Error(error.message);
    }

    return data as {
      success: boolean;
      module: ModuleType;
      transactions_deleted: number;
      categories_deleted: number;
    };
  },
};
