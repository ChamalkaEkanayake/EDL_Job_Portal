import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import type { User, UserRole } from '../types';
import i18n from '../i18n';
<<<<<<< Updated upstream
import { apiClient, JWT_TOKEN_STORAGE_KEY } from '../utils/apiClient';
import { hydratePortalFromBackend, resetPortalCache } from '../utils/portalStorage';
=======
import {
  getSystemUsers,
  saveSystemUsers,
  getPortalSettings,
  appendAuditLog,
} from '../utils/portalStorage';

export interface MockAccount {
  name: string;
  email: string;
  role: UserRole;
  roleLabel: string;
  department?: string;
  avatar?: string;
  description: string;
}

export const MOCK_ACCOUNTS: MockAccount[] = [
  {
    name: 'Chamalka Ekanayaka',
    email: 'applicant@edl.lk',
    role: 'APPLICANT',
    roleLabel: 'Job Applicant',
    description: 'Browse vacancies, submit applications & track status',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
  },
  {
    name: 'Nimali Senanayake',
    email: 'hr@edl.lk',
    role: 'HR',
    roleLabel: 'HR / Recruitment Staff',
    department: 'Human Resources Division',
    description: 'Create vacancies, screen applications & shortlist candidates',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=150&q=80',
  },
  {
    name: 'Eng. Priyantha Silva',
    email: 'director@edl.lk',
    role: 'DIRECTOR',
    roleLabel: 'Director Board Member',
    department: 'Board of Directors',
    description: 'Review shortlisted candidates & grant final approval/rejection',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
  },
  {
    name: 'Chaminda Rathnayake',
    email: 'admin@edl.lk',
    role: 'ADMIN',
    roleLabel: 'System Administrator',
    department: 'IT & Digital Transformation',
    description: 'Manage user access, role permissions & system audit logs',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80',
  },
];
>>>>>>> Stashed changes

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

  const completeAuthSession = async (token: string, user: User): Promise<LoginResult> => {
    localStorage.setItem(JWT_TOKEN_STORAGE_KEY, token);
    setCurrentUser(user);
    try {
      await hydratePortalFromBackend(true);
      return { ok: true, role: user.role };
    } catch (bootErr) {
      localStorage.removeItem(JWT_TOKEN_STORAGE_KEY);
      setCurrentUser(null);
      if (axios.isAxiosError(bootErr)) {
        const status = bootErr.response?.status;
        const bootMsg = (bootErr.response?.data as { message?: string } | undefined)?.message;
        return {
          ok: false,
          error:
            bootMsg ||
            `Credentials verified, but portal data failed to load (HTTP ${status ?? 'Error'}). Please restart the Spring Boot backend.`,
        };
      }
      return {
        ok: false,
        error: 'Credentials verified, but portal data failed to load. Please restart the Spring Boot backend.',
      };
    }
  };

  const login = async (email: string, password: string): Promise<LoginResult> => {
    try {
      const res = await apiClient.post<{ token: string; user: User }>('/api/auth/login', {
        email: email.trim(),
        password,
      });
<<<<<<< HEAD
<<<<<<< Updated upstream
      localStorage.setItem(JWT_TOKEN_STORAGE_KEY, res.data.token);
      setCurrentUser(res.data.user);
      await hydratePortalFromBackend(true);
      return { ok: true, role: res.data.user.role };
=======
      return await completeAuthSession(res.data.token, res.data.user);
>>>>>>> main
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const serverMsg = (err.response?.data as { message?: string } | undefined)?.message;
        return {
          ok: false,
          error:
            serverMsg ||
            (err.code === 'ERR_NETWORK'
              ? i18n.t('auth.errNetwork')
              : i18n.t('auth.errInvalidCredentials')),
        };
      }
      return { ok: false, error: i18n.t('auth.unableSignIn') };
=======
      return {
        ok: false,
        error: i18n.t(
          'auth.errSuspended',
          'Your account has been suspended by a System Administrator. Please contact EDL Helpdesk (1987).'
        ),
      };
>>>>>>> Stashed changes
    }
  };

<<<<<<< Updated upstream
  const register = async (payload: RegisterPayload): Promise<LoginResult> => {
    try {
      const res = await apiClient.post<{ token: string; user: User }>('/api/auth/register', payload);
      return await completeAuthSession(res.data.token, res.data.user);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const serverMsg = (err.response?.data as { message?: string } | undefined)?.message;
        return {
          ok: false,
          error: serverMsg || i18n.t('register.errGeneric'),
        };
      }
      return { ok: false, error: i18n.t('register.errGeneric') };
=======
    const matchedMock = MOCK_ACCOUNTS.find(
      (acc) =>
        acc.email.toLowerCase() === cleanEmail ||
        acc.email.toLowerCase().replace('@ceb.lk', '@edl.lk') === cleanEmail.replace('@ceb.lk', '@edl.lk') ||
        (forcedRole && acc.role === forcedRole)
    );

    const resolvedRole: UserRole =
      matchedSystemUser?.role || matchedMock?.role || forcedRole || 'APPLICANT';

    // 2. Enforce Maintenance Mode for non-Admin users
    if (settings.maintenanceMode && resolvedRole !== 'ADMIN') {
      return {
        ok: false,
        error: i18n.t(
          'auth.errMaintenance',
          'The EDL Job Portal is currently in Maintenance Mode. Only System Administrators can sign in right now.'
        ),
      };
>>>>>>> Stashed changes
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
