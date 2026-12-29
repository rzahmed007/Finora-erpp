import React, { createContext, useCallback, useState } from 'react';
import type {
  LoginInput,
  RegisterInput,
} from '../services/interfaces/authService';
import { localAuthService } from '../services/local/localAuthService';
import type { AuthUser } from '../types/finance';

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  login: (input: LoginInput) => AuthUser;
  register: (input: RegisterInput) => AuthUser;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<AuthUser | null>(() =>
    localAuthService.getCurrentUser()
  );

  const login = useCallback((input: LoginInput) => {
    const loggedIn = localAuthService.login(input);
    setUser(loggedIn);
    return loggedIn;
  }, []);

  const register = useCallback((input: RegisterInput) => {
    const created = localAuthService.register(input);
    setUser(created);
    return created;
  }, []);

  const logout = useCallback(() => {
    localAuthService.logout();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
