import { supabase } from '../../lib/supabase';
import type {
  HomeRelative,
  HomeRelativeMoneyRecord,
  HomeRelativeRepayment,
  RelativeMoneyType,
} from '../../types/finance';

function mapRelative(row: Record<string, unknown>): HomeRelative {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    name: String(row.name),
    relationship: String(row.relationship ?? 'Other'),
    mobileNumber: row.mobile_number ? String(row.mobile_number) : null,
    notes: row.notes ? String(row.notes) : null,
    isArchived: Boolean(row.is_archived),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapMoneyRecord(row: Record<string, unknown>): HomeRelativeMoneyRecord {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    relativeId: String(row.relative_id),
    amount: Number(row.amount),
    moneyType: row.money_type as RelativeMoneyType,
    receivedDate: String(row.received_date),
    dueDate: row.due_date ? String(row.due_date) : null,
    description: row.description ? String(row.description) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapRepayment(row: Record<string, unknown>): HomeRelativeRepayment {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    moneyRecordId: String(row.money_record_id),
    amount: Number(row.amount),
    repaymentDate: String(row.repayment_date),
    notes: row.notes ? String(row.notes) : null,
    createdAt: String(row.created_at),
  };
}

export const relativeMoneyService = {
  // ── Relatives ─────────────────────────────────────────────────────────────
  async getRelatives(userId: string): Promise<HomeRelative[]> {
    const { data, error } = await supabase
      .from('home_relatives')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return (data ?? []).map(mapRelative);
  },

  async createRelative(
    userId: string,
    input: {
      name: string;
      relationship: string;
      mobileNumber?: string;
      notes?: string;
    }
  ): Promise<HomeRelative> {
    const { data, error } = await supabase
      .from('home_relatives')
      .insert({
        user_id: userId,
        name: input.name.trim(),
        relationship: input.relationship,
        mobile_number: input.mobileNumber?.trim() || null,
        notes: input.notes?.trim() || null,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return mapRelative(data);
  },

  async updateRelative(
    userId: string,
    id: string,
    input: {
      name: string;
      relationship: string;
      mobileNumber?: string;
      notes?: string;
    }
  ): Promise<HomeRelative> {
    const { data, error } = await supabase
      .from('home_relatives')
      .update({
        name: input.name.trim(),
        relationship: input.relationship,
        mobile_number: input.mobileNumber?.trim() || null,
        notes: input.notes?.trim() || null,
      })
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return mapRelative(data);
  },

  async archiveRelative(
    userId: string,
    id: string,
    isArchived: boolean
  ): Promise<HomeRelative> {
    const { data, error } = await supabase
      .from('home_relatives')
      .update({ is_archived: isArchived })
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return mapRelative(data);
  },

  async deleteRelative(userId: string, id: string): Promise<void> {
    const { count, error: countError } = await supabase
      .from('home_relative_money_records')
      .select('id', { count: 'exact', head: true })
      .eq('relative_id', id)
      .eq('user_id', userId);

    if (countError) throw new Error(countError.message);
    if ((count ?? 0) > 0) {
      throw new Error(
        'Cannot delete a relative with existing financial records. Archive them instead.'
      );
    }

    const { error } = await supabase
      .from('home_relatives')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) throw new Error(error.message);
  },

  // ── Money Records ─────────────────────────────────────────────────────────
  async getMoneyRecords(userId: string): Promise<HomeRelativeMoneyRecord[]> {
    const { data, error } = await supabase
      .from('home_relative_money_records')
      .select('*')
      .eq('user_id', userId)
      .order('received_date', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return (data ?? []).map(mapMoneyRecord);
  },

  async createMoneyRecord(
    userId: string,
    input: {
      relativeId: string;
      amount: number;
      moneyType: RelativeMoneyType;
      receivedDate: string;
      dueDate?: string;
      description?: string;
    }
  ): Promise<HomeRelativeMoneyRecord> {
    const { data, error } = await supabase
      .from('home_relative_money_records')
      .insert({
        user_id: userId,
        relative_id: input.relativeId,
        amount: input.amount,
        money_type: input.moneyType,
        received_date: input.receivedDate,
        due_date:
          input.moneyType === 'borrowed' && input.dueDate
            ? input.dueDate
            : null,
        description: input.description?.trim() || null,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return mapMoneyRecord(data);
  },

  async deleteMoneyRecord(userId: string, id: string): Promise<void> {
    const { error } = await supabase
      .from('home_relative_money_records')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) throw new Error(error.message);
  },

  // ── Repayments ────────────────────────────────────────────────────────────
  async getRepayments(userId: string): Promise<HomeRelativeRepayment[]> {
    const { data, error } = await supabase
      .from('home_relative_repayments')
      .select('*')
      .eq('user_id', userId)
      .order('repayment_date', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return (data ?? []).map(mapRepayment);
  },

  async createRepayment(
    userId: string,
    input: {
      moneyRecordId: string;
      amount: number;
      repaymentDate: string;
      notes?: string;
    }
  ): Promise<HomeRelativeRepayment> {
    const { data, error } = await supabase
      .from('home_relative_repayments')
      .insert({
        user_id: userId,
        money_record_id: input.moneyRecordId,
        amount: input.amount,
        repayment_date: input.repaymentDate,
        notes: input.notes?.trim() || null,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return mapRepayment(data);
  },

  async deleteRepayment(userId: string, id: string): Promise<void> {
    const { error } = await supabase
      .from('home_relative_repayments')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) throw new Error(error.message);
  },
};
