import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import type { User, UserRole } from '../types';
import { apiClient, JWT_TOKEN_STORAGE_KEY } from '../utils/apiClient';
import { hydratePortalFromBackend, resetPortalCache } from '../utils/portalStorage';

export interface LoginResult {
  ok: boolean;
  error?: string;
  role?: UserRole;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  nic: string;
  phone: string;
  password: string;
}

interface AuthContextType {
  currentUser: User | null;
  login: (email: string, password: string) => Promise<LoginResult>;
  register: (payload: RegisterPayload) => Promise<LoginResult>;
  logout: () => void;
  updateCurrentUser: (patch: Partial<User>) => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const token = localStorage.getItem(JWT_TOKEN_STORAGE_KEY);
      if (!token) return null;
      const saved = localStorage.getItem('edl_user');
      return saved ? (JSON.parse(saved) as User) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('edl_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('edl_user');
      localStorage.removeItem('ceb_user');
    }
  }, [currentUser]);

  const login = async (email: string, password: string): Promise<LoginResult> => {
    try {
      const res = await apiClient.post<{ token: string; user: User }>('/api/auth/login', {
        email: email.trim(),
        password,
      });
      localStorage.setItem(JWT_TOKEN_STORAGE_KEY, res.data.token);
      setCurrentUser(res.data.user);
      await hydratePortalFromBackend(true);
      return { ok: true, role: res.data.user.role };
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const serverMsg = (err.response?.data as { message?: string } | undefined)?.message;
        return {
          ok: false,
          error:
            serverMsg ||
            (err.code === 'ERR_NETWORK'
              ? 'Cannot reach the Spring Boot backend (port 8080). Please ensure the server is running.'
              : 'Invalid email or password.'),
        };
      }
      return { ok: false, error: 'Unable to sign in.' };
    }
  };

  const register = async (payload: RegisterPayload): Promise<LoginResult> => {
    try {
      const res = await apiClient.post<{ token: string; user: User }>('/api/auth/register', payload);
      localStorage.setItem(JWT_TOKEN_STORAGE_KEY, res.data.token);
      setCurrentUser(res.data.user);
      await hydratePortalFromBackend(true);
      return { ok: true, role: res.data.user.role };
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const serverMsg = (err.response?.data as { message?: string } | undefined)?.message;
        return {
          ok: false,
          error: serverMsg || 'Unable to complete registration.',
        };
      }
      return { ok: false, error: 'Unable to complete registration.' };
    }
  };

  const logout = () => {
    localStorage.removeItem(JWT_TOKEN_STORAGE_KEY);
    localStorage.removeItem('edl_user');
    localStorage.removeItem('ceb_user');
    resetPortalCache();
    setCurrentUser(null);
  };

  const updateCurrentUser = (patch: Partial<User>) => {
    setCurrentUser((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        login,
        register,
        logout,
        updateCurrentUser,
        isAuthenticated: !!currentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
