import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  Calendar,
  AppWindow,
  Moon,
  LogOut,
  X,
  CheckCircle2,
} from 'lucide-react';
import type { User as AuthUser, UserRole } from '../../types';
import { useLanguage } from '../../contexts/LanguageContext';
import { translateRoleLabel } from '../../i18n/helpers';

export interface ProfileNavOption {
  label: string;
  to: string;
}

interface ProfileMenuProps {
  currentUser: AuthUser | null;
  navOptions: ProfileNavOption[];
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  onLogout: () => void;
}

const getDefaultLandingKey = (role?: UserRole) =>
  `edl_default_landing_${role || 'APPLICANT'}`;

export const ProfileMenu: React.FC<ProfileMenuProps> = ({
  currentUser,
  navOptions,
  isDarkMode,
  onToggleDarkMode,
  onLogout,
}) => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const containerRef = useRef<HTMLDivElement>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [isDefaultAppOpen, setIsDefaultAppOpen] = useState(false);

  const [defaultRoute, setDefaultRoute] = useState<string>(() => {
    const key = getDefaultLandingKey(currentUser?.role);
    const saved = localStorage.getItem(key) || localStorage.getItem(`ceb_default_landing_${currentUser?.role || 'APPLICANT'}`);
    return saved || navOptions[0]?.to || '/applicant/dashboard';
  });

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        setIsDefaultAppOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

<<<<<<< Updated upstream
  const roleLabel = translateRoleLabel(t, currentUser?.role || 'ADMIN');
=======
  const roleLabel = translateRoleLabel(t, currentUser?.role);
>>>>>>> Stashed changes

  const secondaryBadge =
    currentUser?.role === 'APPLICANT'
      ? currentUser?.id
        ? `#${currentUser.id.slice(-6)}`
        : t('nav.candidateBadge')
      : currentUser?.department || t('brand.portalName');

  const calendarPath = `/${(currentUser?.role || 'APPLICANT').toLowerCase()}/calendar`;

  const handleSaveDefaultRoute = (to: string) => {
    setDefaultRoute(to);
    localStorage.setItem(getDefaultLandingKey(currentUser?.role), to);
    setIsDefaultAppOpen(false);
  };

  return (
    <div ref={containerRef} className="relative pl-2 border-l border-slate-200">
      {/* TopBar Profile Trigger */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex items-center gap-2.5 p-1 pr-2 rounded-xl hover:bg-slate-100/80 transition cursor-pointer"
        aria-expanded={isOpen}
        aria-haspopup="menu"
        title={t('nav.accountMenu')}
      >
        <div className="relative">
          {currentUser?.avatar ? (
            <img
              src={currentUser.avatar}
              alt={currentUser.name}
              className="w-8 h-8 rounded-full object-cover ring-1 ring-slate-200"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-sky-100 text-sky-700 font-bold text-xs flex items-center justify-center">
              {currentUser?.name?.charAt(0) || 'U'}
            </div>
          )}
          <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-emerald-500 ring-1 ring-white" />
        </div>

        <div className="hidden sm:block text-left text-xs leading-tight">
          <p className="font-bold text-slate-800 line-clamp-1">{currentUser?.name}</p>
          <span className="text-[10px] text-slate-500 font-medium">{roleLabel}</span>
        </div>
      </button>

      {/* Dropdown Menu matching screenshot */}
      {isOpen && (
        <div
          role="menu"
          className="absolute right-0 mt-2.5 w-72 bg-white rounded-2xl border border-slate-200/90 shadow-xl z-50 overflow-hidden"
        >
          {/* User Identity Header */}
          <div className="p-4 flex items-center gap-3.5">
            {currentUser?.avatar ? (
              <img
                src={currentUser.avatar}
                alt={currentUser.name}
                className="w-11 h-11 rounded-full object-cover ring-1 ring-slate-200 shrink-0"
              />
            ) : (
              <div className="w-11 h-11 rounded-full bg-sky-100 text-sky-700 font-bold text-sm flex items-center justify-center shrink-0">
                {currentUser?.name?.charAt(0) || 'U'}
              </div>
            )}

            <div className="min-w-0 space-y-1.5">
              <p className="text-sm font-bold text-slate-900 leading-tight truncate">
                {currentUser?.name || t('nav.portalUser')}
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-semibold">
                  {roleLabel}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-medium truncate max-w-[120px]">
                  {secondaryBadge}
                </span>
              </div>
            </div>
          </div>

          {/* Primary Actions */}
          <div className="border-t border-slate-100 py-1.5">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                navigate(
                  currentUser?.role === 'APPLICANT'
                    ? '/applicant/profile'
                    : navOptions[0]?.to || '/applicant/profile'
                );
              }}
              className="w-full px-4 py-2.5 flex items-center gap-3 text-xs font-medium text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              <User className="w-4 h-4 text-slate-500" />
              <span>{t('nav.profileMenuProfile')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                navigate(calendarPath);
              }}
              className="w-full px-4 py-2.5 flex items-center gap-3 text-xs font-medium text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              <Calendar className="w-4 h-4 text-slate-500" />
              <span>{t('nav.calendar')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                setIsDefaultAppOpen(true);
              }}
              className="w-full px-4 py-2.5 flex items-center gap-3 text-xs font-medium text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              <AppWindow className="w-4 h-4 text-slate-500" />
              <span>{t('nav.defaultApp')}</span>
            </button>
          </div>

          {/* Dark Mode Toggle */}
          <div className="border-t border-slate-100 py-1.5">
            <div className="px-4 py-2.5 flex items-center justify-between text-xs font-medium text-slate-700">
              <div className="flex items-center gap-3">
                <Moon className="w-4 h-4 text-slate-500" />
                <span>{t('nav.darkMode')}</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isDarkMode}
                onClick={onToggleDarkMode}
                className={`relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors cursor-pointer ${isDarkMode ? 'bg-sky-600' : 'bg-slate-200'
                  }`}
              >
                <span
                  className={`pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow-xs transform transition ${isDarkMode ? 'translate-x-4' : 'translate-x-0'
                    }`}
                />
              </button>
            </div>
          </div>

          {/* Logout */}
          <div className="border-t border-slate-100 py-1.5">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onLogout();
              }}
              className="w-full px-4 py-2.5 flex items-center gap-3 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4 text-rose-500" />
              <span>{t('nav.logout')}</span>
            </button>
          </div>
        </div>
      )}

      {/* Default App / Page After Login Modal */}
      {isDefaultAppOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
                  <AppWindow className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">{t('nav.defaultPageModalTitle')}</h3>
                  <p className="text-[11px] text-slate-500">
                    {t('nav.defaultPageModalSub')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsDefaultAppOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              {navOptions.map((opt) => {
                const selected = defaultRoute === opt.to;
                return (
                  <button
                    key={opt.to}
                    type="button"
                    onClick={() => handleSaveDefaultRoute(opt.to)}
                    className={`w-full px-4 py-3 rounded-2xl border text-left text-xs font-semibold flex items-center justify-between transition cursor-pointer ${selected
                      ? 'bg-sky-50 border-sky-300 text-sky-900'
                      : 'bg-slate-50 border-slate-200/80 text-slate-700 hover:bg-slate-100'
                      }`}
                  >
                    <span>{opt.label}</span>
                    {selected && <CheckCircle2 className="w-4 h-4 text-sky-600" />}
                  </button>
                );
              })}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setIsDefaultAppOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                {t('common.close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
