import { supabase } from '../../lib/supabase';
import type {
  CreateHomeUserInput,
  HomeUser,
  HomeUserStatus,
} from '../../types/homeUsers';

interface HomeUserRow {
  id: string;
  owner_id: string;
  member_user_id: string;
  full_name: string;
  mobile_number: string;
  status: HomeUserStatus;
  invited_at: string;
  created_at: string;
  updated_at: string;
}

function mapHomeUser(row: HomeUserRow): HomeUser {
  return {
    id: row.id,
    ownerId: row.owner_id,
    memberUserId: row.member_user_id,
    fullName: row.full_name,
    mobileNumber: row.mobile_number,
    status: row.status,
    invitedAt: row.invited_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export const homeUsersService = {
  async getHomeUsers(ownerId: string): Promise<HomeUser[]> {
    const { data, error } = await supabase
      .from('home_users')
      .select('*')
      .eq('owner_id', ownerId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    return (data as HomeUserRow[]).map(mapHomeUser);
  },

  async getMembershipForUser(userId: string): Promise<HomeUser | null> {
    const { data, error } = await supabase
      .from('home_users')
      .select('*')
      .eq('member_user_id', userId)
      .eq('status', 'active')
      .maybeSingle();

    if (error || !data) return null;
    return mapHomeUser(data as HomeUserRow);
  },

  async createHomeUser(input: CreateHomeUserInput): Promise<HomeUser> {
    const { data, error } = await supabase.functions.invoke('create-home-user', {
      body: input,
    });

    if (error) {
      throw new Error(error.message || 'Failed to create Home user.');
    }

    if (data?.error) {
      throw new Error(data.error);
    }

    return mapHomeUser(data.homeUser as HomeUserRow);
  },

  async updateHomeUserStatus(
    id: string,
    status: HomeUserStatus
  ): Promise<HomeUser> {
    const { data, error } = await supabase
      .from('home_users')
      .update({ status })
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return mapHomeUser(data as HomeUserRow);
  },
};
