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

export interface IAuthService {
  getCurrentUser(): AuthUser | null;
  register(input: RegisterInput): AuthUser;
  login(input: LoginInput): AuthUser;
  logout(): void;
}
