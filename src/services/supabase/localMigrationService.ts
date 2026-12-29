import { assertSupabaseConfigured, supabase } from '../../lib/supabase';
import type { Category, ModuleType, Transaction } from '../../types/finance';

const TX_STORAGE_KEY = 'finora_transactions_v1';
const CAT_STORAGE_KEY = 'finora_categories_v1';

export interface LocalDataSummary {
  hasLocalData: boolean;
  transactionCount: number;
  categoryCount: number;
  alreadyMigrated: boolean;
}

function readLocalArray<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function isDemoTransaction(tx: Transaction): boolean {
  const id = String(tx.id || '').toLowerCase();
  return id.startsWith('demo_') || id.startsWith('sample_');
}

function isValidTransaction(tx: Transaction): boolean {
  if (!tx || isDemoTransaction(tx)) return false;
  if (tx.moduleType !== 'home' && tx.moduleType !== 'personal') return false;
  if (tx.transactionType !== 'income' && tx.transactionType !== 'expense')
    return false;
  if (!Number.isFinite(Number(tx.amount)) || Number(tx.amount) <= 0)
    return false;
  if (!tx.transactionDate || !/^\d{4}-\d{2}-\d{2}$/.test(tx.transactionDate))
    return false;
  return true;
}

export const localMigrationService = {
  getLocalDataSummary(userId?: string): LocalDataSummary {
    const txs = readLocalArray<Transaction>(TX_STORAGE_KEY).filter(
      isValidTransaction
    );
    const cats = readLocalArray<Category>(CAT_STORAGE_KEY);
    const alreadyMigrated = userId
      ? localStorage.getItem(`finora_migrated_to_supabase_${userId}`) === 'true'
      : false;

    return {
      hasLocalData: txs.length > 0,
      transactionCount: txs.length,
      categoryCount: cats.length,
      alreadyMigrated,
    };
  },

  exportLocalBackupJson(): string {
    const txs = readLocalArray<Transaction>(TX_STORAGE_KEY).filter(
      isValidTransaction
    );
    const cats = readLocalArray<Category>(CAT_STORAGE_KEY);
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        transactions: txs,
        categories: cats,
      },
      null,
      2
    );
  },

  async migrateLocalDataToSupabase(): Promise<{
    migratedTransactions: number;
    migratedCategories: number;
  }> {
    assertSupabaseConfigured();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError || !user) {
      throw new Error('You must be signed in to migrate local data.');
    }

    const flagKey = `finora_migrated_to_supabase_${user.id}`;
    if (localStorage.getItem(flagKey) === 'true') {
      throw new Error('Local data has already been migrated to this account.');
    }

    const localTxs = readLocalArray<Transaction>(TX_STORAGE_KEY).filter(
      isValidTransaction
    );
    const localCats = readLocalArray<Category>(CAT_STORAGE_KEY);

    if (localTxs.length === 0) {
      localStorage.setItem(flagKey, 'true');
      return { migratedTransactions: 0, migratedCategories: 0 };
    }

    // Fetch existing Supabase categories for this user
    const { data: existingCats, error: catFetchError } = await supabase
      .from('categories')
      .select('id, module_type, category_type, name')
      .eq('user_id', user.id);

    if (catFetchError) throw new Error(catFetchError.message);

    const categoryMap = new Map<string, string>();
    for (const c of existingCats || []) {
      const key = `${c.module_type}:${c.category_type}:${c.name.toLowerCase()}`;
      categoryMap.set(key, c.id);
    }

    let migratedCategories = 0;
    const localCatIdToRemoteId = new Map<string, string>();

    for (const lc of localCats) {
      const mod: ModuleType =
        lc.moduleType === 'personal' ? 'personal' : 'home';
      const type = lc.type === 'income' ? 'income' : 'expense';
      const key = `${mod}:${type}:${lc.name.trim().toLowerCase()}`;

      if (categoryMap.has(key)) {
        localCatIdToRemoteId.set(lc.id, categoryMap.get(key)!);
      } else if (lc.name.trim()) {
        const { data: insertedCat, error: insertCatErr } = await supabase
          .from('categories')
          .insert({
            user_id: user.id,
            module_type: mod,
            category_type: type,
            name: lc.name.trim(),
          })
          .select('id')
          .single();

        if (!insertCatErr && insertedCat) {
          categoryMap.set(key, insertedCat.id);
          localCatIdToRemoteId.set(lc.id, insertedCat.id);
          migratedCategories++;
        }
      }
    }

    // Prepare transactions
    const rowsToInsert = [];
    for (const tx of localTxs) {
      let remoteCategoryId = localCatIdToRemoteId.get(tx.categoryId);
      if (!remoteCategoryId) {
        const fallbackName =
          tx.transactionType === 'income' ? 'other income' : 'other expenses';
        const fallbackKey = `${tx.moduleType}:${tx.transactionType}:${fallbackName}`;
        remoteCategoryId = categoryMap.get(fallbackKey);
      }
      if (!remoteCategoryId) continue;

      rowsToInsert.push({
        user_id: user.id,
        module_type: tx.moduleType,
        transaction_type: tx.transactionType,
        category_id: remoteCategoryId,
        amount: Number(tx.amount),
        description: tx.description || '',
        transaction_date: tx.transactionDate,
      });
    }

    if (rowsToInsert.length > 0) {
      const { error: txInsertErr } = await supabase
        .from('transactions')
        .insert(rowsToInsert);
      if (txInsertErr) throw new Error(txInsertErr.message);
    }

    localStorage.setItem(flagKey, 'true');
    return {
      migratedTransactions: rowsToInsert.length,
      migratedCategories,
    };
  },
};
