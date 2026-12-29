import type { AuthUser } from '../../types/finance';

export interface RegisterInput {
  fullName: string;
  mobileNumber: string;
  password: string;
}

export interface LoginInput {
  mobileNumber: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterResult {
  user: AuthUser | null;
  requiresPhoneConfirmation: boolean;
}

export interface IAuthService {
  getCurrentUser(): Promise<AuthUser | null>;
  register(input: RegisterInput): Promise<RegisterResult>;
  verifyPhoneOtp(mobileNumber: string, token: string): Promise<AuthUser>;
  login(input: LoginInput): Promise<AuthUser>;
  logout(): Promise<void>;
  sendPasswordResetOtp(mobileNumber: string): Promise<void>;
  verifyPasswordResetOtp(mobileNumber: string, token: string): Promise<void>;
  updatePassword(newPassword: string): Promise<void>;
  onAuthStateChange(callback: (user: AuthUser | null) => void): () => void;
}
