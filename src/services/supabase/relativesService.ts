import { assertSupabaseConfigured, supabase } from '../../lib/supabase';
import type {
  Relative,
  RelativePaymentStatus,
  RelativeTransaction,
  RelativeTransactionType,
} from '../../types/relatives';

async function requireUserId(): Promise<string> {
  assertSupabaseConfigured();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) {
    throw new Error('Authentication required');
  }
  return user.id;
}

function mapRelative(row: Record<string, unknown>): Relative {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    name: String(row.name),
    phone: row.phone ? String(row.phone) : '',
    note: row.note ? String(row.note) : '',
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapRelativeTransaction(
  row: Record<string, unknown>
): RelativeTransaction {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    relativeId: String(row.relative_id),
    transactionType: row.transaction_type as RelativeTransactionType,
    amount: Number(row.amount),
    transactionDate: String(row.transaction_date),
    description: row.description ? String(row.description) : '',
    paymentStatus: (row.payment_status as RelativePaymentStatus) || 'completed',
    ledgerTransactionId: row.ledger_transaction_id
      ? String(row.ledger_transaction_id)
      : null,
    createdAt: String(row.created_at),
  };
}

export const relativesService = {
  async getRelatives(): Promise<Relative[]> {
    const userId = await requireUserId();
    const { data, error } = await supabase
      .from('relatives')
      .select('*')
      .eq('user_id', userId)
      .order('name', { ascending: true });

    if (error) throw new Error(error.message);
    return (data ?? []).map(mapRelative);
  },

  async createRelative(input: {
    name: string;
    phone?: string;
    note?: string;
  }): Promise<Relative> {
    const userId = await requireUserId();
    const { data, error } = await supabase
      .from('relatives')
      .insert({
        user_id: userId,
        name: input.name.trim(),
        phone: input.phone?.trim() ?? '',
        note: input.note?.trim() ?? '',
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return mapRelative(data);
  },

  async deleteRelative(id: string): Promise<void> {
    const userId = await requireUserId();
    const { error } = await supabase
      .from('relatives')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) throw new Error(error.message);
  },

  async getRelativeTransactions(): Promise<RelativeTransaction[]> {
    const userId = await requireUserId();
    const { data, error } = await supabase
      .from('relative_transactions')
      .select('*')
      .eq('user_id', userId)
      .order('transaction_date', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return (data ?? []).map(mapRelativeTransaction);
  },

  async createRelativeTransaction(input: {
    relativeId: string;
    transactionType: RelativeTransactionType;
    amount: number;
    transactionDate: string;
    description?: string;
    paymentStatus?: RelativePaymentStatus;
    ledgerTransactionId?: string | null;
  }): Promise<RelativeTransaction> {
    const userId = await requireUserId();
    const { data, error } = await supabase
      .from('relative_transactions')
      .insert({
        user_id: userId,
        relative_id: input.relativeId,
        transaction_type: input.transactionType,
        amount: input.amount,
        transaction_date: input.transactionDate,
        description: input.description?.trim() ?? '',
        payment_status: input.paymentStatus ?? 'completed',
        ledger_transaction_id: input.ledgerTransactionId ?? null,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return mapRelativeTransaction(data);
  },

  async deleteRelativeTransaction(id: string): Promise<void> {
    const userId = await requireUserId();
    const { error } = await supabase
      .from('relative_transactions')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) throw new Error(error.message);
  },
};
