import type { AuthUser } from '../../types/finance';
import type {
  IAuthService,
  LoginInput,
  RegisterInput,
} from '../interfaces/authService';

interface StoredUserRecord extends AuthUser {
  password: string; // Prototype-only local storage; never use in production
}

const USERS_KEY = 'finora_auth_users_v1';
const SESSION_KEY = 'finora_auth_session_v1';

function readUsers(): StoredUserRecord[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    return raw ? (JSON.parse(raw) as StoredUserRecord[]) : [];
  } catch {
    return [];
  }
}

function writeUsers(users: StoredUserRecord[]): void {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function toAuthUser(record: StoredUserRecord): AuthUser {
  return {
    id: record.id,
    fullName: record.fullName,
    email: record.email,
    mobileNumber: record.mobileNumber,
    createdAt: record.createdAt,
  };
}

export const localAuthService: IAuthService = {
  getCurrentUser(): AuthUser | null {
    try {
      const raw =
        localStorage.getItem(SESSION_KEY) ||
        sessionStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const sessionUser = JSON.parse(raw) as AuthUser;
      return sessionUser?.id ? sessionUser : null;
    } catch {
      return null;
    }
  },

  register(input: RegisterInput): AuthUser {
    const users = readUsers();
    const normalizedEmail = input.email.trim().toLowerCase();

    if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      throw new Error('An account with this email address already exists.');
    }

    const newRecord: StoredUserRecord = {
      id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      fullName: input.fullName.trim(),
      email: normalizedEmail,
      mobileNumber: input.mobileNumber?.trim() || '',
      password: input.password,
      createdAt: new Date().toISOString(),
    };

    writeUsers([...users, newRecord]);
    const authUser = toAuthUser(newRecord);
    localStorage.setItem(SESSION_KEY, JSON.stringify(authUser));
    return authUser;
  },

  login(input: LoginInput): AuthUser {
    const users = readUsers();
    const normalizedEmail = input.email.trim().toLowerCase();
    const found = users.find(
      (u) => u.email.toLowerCase() === normalizedEmail
    );

    if (!found || found.password !== input.password) {
      throw new Error('Invalid email address or password.');
    }

    const authUser = toAuthUser(found);
    if (input.rememberMe) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(authUser));
      sessionStorage.removeItem(SESSION_KEY);
    } else {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(authUser));
      localStorage.removeItem(SESSION_KEY);
    }
    return authUser;
  },

  logout(): void {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  },
};
