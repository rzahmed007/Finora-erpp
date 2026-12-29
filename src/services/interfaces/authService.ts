import type { AuthUser } from '../../types/finance';

export interface RegisterInput {
  fullName: string;
  email: string;
  mobileNumber?: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterResult {
  user: AuthUser | null;
  requiresEmailConfirmation: boolean;
}

export interface IAuthService {
  getCurrentUser(): Promise<AuthUser | null>;
  register(input: RegisterInput): Promise<RegisterResult>;
  login(input: LoginInput): Promise<AuthUser>;
  logout(): Promise<void>;
  resetPasswordForEmail(email: string, redirectTo?: string): Promise<void>;
  updatePassword(newPassword: string): Promise<void>;
  onAuthStateChange(callback: (user: AuthUser | null) => void): () => void;
}
