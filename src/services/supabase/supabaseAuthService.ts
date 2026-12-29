import type { User } from '@supabase/supabase-js';
import {
  assertSupabaseConfigured,
  isSupabaseConfigured,
  supabase,
} from '../../lib/supabase';
import type { AuthUser } from '../../types/finance';
import type {
  IAuthService,
  LoginInput,
  RegisterInput,
  RegisterResult,
} from '../interfaces/authService';

export function normalizeIndianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('91') && digits.length === 12) {
    return `+${digits}`;
  }
  if (digits.length === 10) {
    return `+91${digits}`;
  }
  if (raw.trim().startsWith('+')) {
    return raw.trim();
  }
  return `+91${digits}`;
}

function mapSupabaseUser(user: User): AuthUser {
  const metadata = user.user_metadata || {};
  const phone = user.phone || (metadata.mobile_number as string) || '';
  return {
    id: user.id,
    fullName:
      (metadata.full_name as string) ||
      (metadata.name as string) ||
      phone ||
      'Finora User',
    email: user.email || '',
    mobileNumber: phone || undefined,
    createdAt: user.created_at || new Date().toISOString(),
  };
}

function normalizeAuthError(error: { message?: string }): Error {
  const msg = error.message || 'Authentication failed.';
  const lower = msg.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return new Error('Invalid mobile number or password.');
  }
  if (lower.includes('phone not confirmed')) {
    return new Error(
      'Your mobile number has not been verified yet. Please verify with OTP.'
    );
  }
  if (lower.includes('user already registered')) {
    return new Error('An account with this mobile number already exists.');
  }
  if (lower.includes('token has expired') || lower.includes('invalid')) {
    return new Error('Invalid or expired OTP. Please try again.');
  }
  return new Error(msg);
}

export const supabaseAuthService: IAuthService = {
  async getCurrentUser(): Promise<AuthUser | null> {
    if (!isSupabaseConfigured) return null;
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();
    if (error || !session?.user) {
      return null;
    }
    return mapSupabaseUser(session.user);
  },

  async register(input: RegisterInput): Promise<RegisterResult> {
    assertSupabaseConfigured();
    const phone = normalizeIndianPhone(input.mobileNumber);
    const fullName = input.fullName.trim();

    const { data, error } = await supabase.auth.signUp({
      phone,
      password: input.password,
      options: {
        data: {
          full_name: fullName,
          mobile_number: phone,
        },
      },
    });

    if (error) {
      throw normalizeAuthError(error);
    }

    if (!data.user) {
      throw new Error('Registration failed. Please try again.');
    }

    const requiresPhoneConfirmation = !data.session;
    return {
      user: data.session ? mapSupabaseUser(data.user) : null,
      requiresPhoneConfirmation,
    };
  },

  async verifyPhoneOtp(mobileNumber: string, token: string): Promise<AuthUser> {
    assertSupabaseConfigured();
    const phone = normalizeIndianPhone(mobileNumber);

    const { data, error } = await supabase.auth.verifyOtp({
      phone,
      token: token.trim(),
      type: 'sms',
    });

    if (error) {
      throw normalizeAuthError(error);
    }
    if (!data.user) {
      throw new Error('OTP verification failed. Please try again.');
    }
    return mapSupabaseUser(data.user);
  },

  async login(input: LoginInput): Promise<AuthUser> {
    assertSupabaseConfigured();
    const phone = normalizeIndianPhone(input.mobileNumber);

    const { data, error } = await supabase.auth.signInWithPassword({
      phone,
      password: input.password,
    });

    if (error) {
      throw normalizeAuthError(error);
    }
    if (!data.user) {
      throw new Error('Login failed. Please try again.');
    }
    return mapSupabaseUser(data.user);
  },

  async logout(): Promise<void> {
    if (!isSupabaseConfigured) return;
    const { error } = await supabase.auth.signOut();
    if (error) {
      throw normalizeAuthError(error);
    }
  },

  async sendPasswordResetOtp(mobileNumber: string): Promise<void> {
    assertSupabaseConfigured();
    const phone = normalizeIndianPhone(mobileNumber);
    const { error } = await supabase.auth.signInWithOtp({
      phone,
      options: {
        shouldCreateUser: false,
      },
    });
    if (error) {
      throw normalizeAuthError(error);
    }
  },

  async verifyPasswordResetOtp(
    mobileNumber: string,
    token: string
  ): Promise<void> {
    assertSupabaseConfigured();
    const phone = normalizeIndianPhone(mobileNumber);
    const { error } = await supabase.auth.verifyOtp({
      phone,
      token: token.trim(),
      type: 'sms',
    });
    if (error) {
      throw normalizeAuthError(error);
    }
  },

  async updatePassword(newPassword: string): Promise<void> {
    assertSupabaseConfigured();
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });
    if (error) {
      throw normalizeAuthError(error);
    }
  },

  onAuthStateChange(callback: (user: AuthUser | null) => void): () => void {
    if (!isSupabaseConfigured) {
      return () => {};
    }
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      callback(session?.user ? mapSupabaseUser(session.user) : null);
    });
    return () => subscription.unsubscribe();
  },
};
