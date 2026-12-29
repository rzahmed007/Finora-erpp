import type { User } from '@supabase/supabase-js';
import { assertSupabaseConfigured, isSupabaseConfigured, supabase } from '../../lib/supabase';
import type { AuthUser } from '../../types/finance';
import type {
  IAuthService,
  LoginInput,
  RegisterInput,
  RegisterResult,
} from '../interfaces/authService';

function mapSupabaseUser(user: User): AuthUser {
  const metadata = user.user_metadata || {};
  return {
    id: user.id,
    fullName:
      (metadata.full_name as string) ||
      (metadata.name as string) ||
      user.email?.split('@')[0] ||
      'Finora User',
    email: user.email || '',
    mobileNumber: (metadata.mobile_number as string) || undefined,
    createdAt: user.created_at || new Date().toISOString(),
  };
}

function normalizeAuthError(error: { message?: string; status?: number }): Error {
  const msg = error.message || 'Authentication failed.';
  if (msg.toLowerCase().includes('invalid login credentials')) {
    return new Error('Invalid email or password.');
  }
  if (msg.toLowerCase().includes('email not confirmed')) {
    return new Error(
      'Your email address has not been verified yet. Please check your inbox for the confirmation link.'
    );
  }
  if (msg.toLowerCase().includes('user already registered')) {
    return new Error('An account with this email already exists.');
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
    const email = input.email.trim().toLowerCase();
    const fullName = input.fullName.trim();
    const mobileNumber = input.mobileNumber?.trim() || undefined;

    const { data, error } = await supabase.auth.signUp({
      email,
      password: input.password,
      options: {
        data: {
          full_name: fullName,
          mobile_number: mobileNumber,
        },
        emailRedirectTo: `${window.location.origin}/login`,
      },
    });

    if (error) {
      throw normalizeAuthError(error);
    }

    if (!data.user) {
      throw new Error('Registration failed. Please try again.');
    }

    // If email confirmation is enabled, session will be null until verified
    const requiresEmailConfirmation = !data.session;
    return {
      user: data.session ? mapSupabaseUser(data.user) : null,
      requiresEmailConfirmation,
    };
  },

  async login(input: LoginInput): Promise<AuthUser> {
    assertSupabaseConfigured();
    const email = input.email.trim().toLowerCase();

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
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

  async resetPasswordForEmail(email: string, redirectTo?: string): Promise<void> {
    assertSupabaseConfigured();
    const { error } = await supabase.auth.resetPasswordForEmail(
      email.trim().toLowerCase(),
      {
        redirectTo: redirectTo || `${window.location.origin}/forgot-password?mode=reset`,
      }
    );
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
