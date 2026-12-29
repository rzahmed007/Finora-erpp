import React, { createContext, useCallback, useEffect, useState } from 'react';
import type {
  LoginInput,
  RegisterInput,
  RegisterResult,
} from '../services/interfaces/authService';
import { supabaseAuthService } from '../services/supabase/supabaseAuthService';
import type { AuthUser } from '../types/finance';

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (input: LoginInput) => Promise<AuthUser>;
  register: (input: RegisterInput) => Promise<RegisterResult>;
  verifyPhoneOtp: (mobileNumber: string, token: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
  sendPasswordResetOtp: (mobileNumber: string) => Promise<void>;
  verifyPasswordResetOtp: (
    mobileNumber: string,
    token: string
  ) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    supabaseAuthService
      .getCurrentUser()
      .then((currentUser) => {
        if (mounted) {
          setUser(currentUser);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (mounted) {
          setUser(null);
          setIsLoading(false);
        }
      });

    const unsubscribe = supabaseAuthService.onAuthStateChange((nextUser) => {
      if (mounted) {
        setUser(nextUser);
        setIsLoading(false);
      }
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const login = useCallback(async (input: LoginInput) => {
    const loggedIn = await supabaseAuthService.login(input);
    setUser(loggedIn);
    return loggedIn;
  }, []);

  const register = useCallback(async (input: RegisterInput) => {
    const result = await supabaseAuthService.register(input);
    if (result.user) {
      setUser(result.user);
    }
    return result;
  }, []);

  const verifyPhoneOtp = useCallback(
    async (mobileNumber: string, token: string) => {
      const verifiedUser = await supabaseAuthService.verifyPhoneOtp(
        mobileNumber,
        token
      );
      setUser(verifiedUser);
      return verifiedUser;
    },
    []
  );

  const logout = useCallback(async () => {
    await supabaseAuthService.logout();
    setUser(null);
  }, []);

  const sendPasswordResetOtp = useCallback(async (mobileNumber: string) => {
    await supabaseAuthService.sendPasswordResetOtp(mobileNumber);
  }, []);

  const verifyPasswordResetOtp = useCallback(
    async (mobileNumber: string, token: string) => {
      await supabaseAuthService.verifyPasswordResetOtp(mobileNumber, token);
    },
    []
  );

  const updatePassword = useCallback(async (newPassword: string) => {
    await supabaseAuthService.updatePassword(newPassword);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: Boolean(user),
        login,
        register,
        verifyPhoneOtp,
        logout,
        sendPasswordResetOtp,
        verifyPasswordResetOtp,
        updatePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
