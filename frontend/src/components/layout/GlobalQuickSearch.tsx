import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, Briefcase, FileText, Users, ArrowRight } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import {
  translateApplicationStatus,
  translateRoleLabel,
  translateVacancyStatus,
} from '../../i18n/helpers';
import {
  getHrVacancies,
  getApplicantApplications,
  getHrApplications,
  getSystemUsers,
} from '../../utils/portalStorage';

interface SearchResultItem {
  id: string;
  group: 'vacancies' | 'applications' | 'users';
  title: string;
  subtitle: string;
  badge: string;
  to: string;
}

export const GlobalQuickSearch: React.FC = () => {
  const { currentUser } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsFocused(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFocused(false);
        inputRef.current?.blur();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || !currentUser) return { vacancies: [], applications: [], users: [] };

    const role = currentUser.role;

    // 1. Vacancies
    const allVacancies = getHrVacancies();
    const visibleVacancies =
      role === 'APPLICANT'
        ? allVacancies.filter((v) => v.status === 'PUBLISHED')
        : allVacancies;

    const matchingVacancies: SearchResultItem[] = visibleVacancies
      .filter(
        (v) =>
          v.title.toLowerCase().includes(q) ||
          v.jobCode.toLowerCase().includes(q) ||
          v.department.toLowerCase().includes(q) ||
          v.location.toLowerCase().includes(q)
      )
      .slice(0, 5)
      .map((v) => ({
        id: `vac-${v.id}`,
        group: 'vacancies',
        title: v.title,
        subtitle: `${v.jobCode} • ${v.department}`,
        badge:
          v.status === 'PUBLISHED'
            ? t('search.closesBadge', { date: v.closingDate })
            : translateVacancyStatus(t, v.status),
        to:
          role === 'APPLICANT'
            ? `/applicant/vacancies?vacancyId=${v.id}`
            : role === 'HR'
            ? '/hr/vacancies'
            : role === 'DIRECTOR'
            ? '/director/shortlisted'
            : '/admin/departments',
      }));

    // 2. Applications
    let matchingApplications: SearchResultItem[] = [];
    if (role === 'APPLICANT') {
      matchingApplications = getApplicantApplications(currentUser.email)
        .filter(
          (a) =>
            a.jobTitle.toLowerCase().includes(q) ||
            a.referenceNo.toLowerCase().includes(q) ||
            a.department.toLowerCase().includes(q) ||
            a.status.toLowerCase().includes(q)
        )
        .slice(0, 5)
        .map((a) => ({
          id: `app-${a.id}`,
          group: 'applications',
          title: a.jobTitle,
          subtitle: `${a.referenceNo} • ${a.department}`,
          badge: translateApplicationStatus(t, a.status),
          to: `/applicant/applications?appId=${a.id}`,
        }));
    } else {
      matchingApplications = getHrApplications()
        .filter(
          (a) =>
            a.candidateName.toLowerCase().includes(q) ||
            a.referenceNo.toLowerCase().includes(q) ||
            a.jobTitle.toLowerCase().includes(q) ||
            a.status.toLowerCase().includes(q)
        )
        .slice(0, 5)
        .map((a) => ({
          id: `hr-app-${a.id}`,
          group: 'applications',
          title: `${a.candidateName} — ${a.jobTitle}`,
          subtitle: `${a.referenceNo} • ${a.department}`,
          badge: translateApplicationStatus(t, a.status),
          to:
            role === 'HR'
              ? '/hr/applications'
              : role === 'DIRECTOR'
              ? '/director/shortlisted'
              : '/admin/dashboard',
        }));
    }

    // 3. System Users (Admin only)
    const matchingUsers: SearchResultItem[] =
      role === 'ADMIN'
        ? getSystemUsers()
            .filter(
              (u) =>
                u.name.toLowerCase().includes(q) ||
                u.email.toLowerCase().includes(q) ||
                u.role.toLowerCase().includes(q)
            )
            .slice(0, 4)
            .map((u) => ({
              id: `usr-${u.id}`,
              group: 'users',
              title: u.name,
              subtitle: `${u.email} • ${u.department}`,
              badge: translateRoleLabel(t, u.role),
              to: '/admin/users',
            }))
        : [];

    return {
      vacancies: matchingVacancies,
      applications: matchingApplications,
      users: matchingUsers,
    };
  }, [query, currentUser, t]);

  const flatResults = useMemo(
    () => [...results.vacancies, ...results.applications, ...results.users],
    [results]
  );

  const showDropdown = isFocused && query.trim().length > 0;

  const handleSelect = (item: SearchResultItem) => {
    setIsFocused(false);
    setQuery('');
    navigate(item.to);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && flatResults.length > 0) {
      e.preventDefault();
      handleSelect(flatResults[0]);
    }
  };

  return (
    <div ref={containerRef} className="relative hidden lg:block w-64 xl:w-80">
      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        ref={inputRef}
        type="text"
        value={query}
        onFocus={() => setIsFocused(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          setIsFocused(true);
        }}
        onKeyDown={handleKeyDown}
        placeholder={t('nav.searchPlaceholder')}
        className="w-full pl-8 pr-8 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500 focus:bg-white text-slate-800 placeholder-slate-400 transition"
      />
      {query && (
        <button
          type="button"
          onClick={() => {
            setQuery('');
            inputRef.current?.focus();
          }}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded text-slate-400 hover:text-slate-700 cursor-pointer"
          title={t('search.clearSearch')}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}

      {showDropdown && (
        <div className="absolute left-0 right-0 mt-2 w-[380px] max-w-[90vw] bg-white rounded-2xl border border-slate-200 shadow-2xl z-50 overflow-hidden">
          {flatResults.length === 0 ? (
            <div className="p-5 text-center text-xs text-slate-500">
              {t('search.noResults', { query: query.trim() })}
            </div>
          ) : (
            <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
              {results.vacancies.length > 0 && (
                <div className="p-2">
                  <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Briefcase className="w-3 h-3 text-sky-600" />
                    <span>{t('search.openVacanciesGroup', { count: results.vacancies.length })}</span>
                  </div>
                  <div className="space-y-0.5">
                    {results.vacancies.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelect(item)}
                        className="w-full px-2.5 py-2 rounded-xl hover:bg-sky-50/70 text-left flex items-center justify-between gap-2 transition cursor-pointer group"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800 truncate group-hover:text-sky-700">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">{item.subtitle}</p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                            {item.badge}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-sky-600" />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.applications.length > 0 && (
                <div className="p-2">
                  <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <FileText className="w-3 h-3 text-emerald-600" />
                    <span>
                      {currentUser?.role === 'APPLICANT'
                        ? t('search.myApplicationsGroup', { count: results.applications.length })
                        : t('search.applicationsGroup', { count: results.applications.length })}
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    {results.applications.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelect(item)}
                        className="w-full px-2.5 py-2 rounded-xl hover:bg-sky-50/70 text-left flex items-center justify-between gap-2 transition cursor-pointer group"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800 truncate group-hover:text-sky-700">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">{item.subtitle}</p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                            {item.badge}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-sky-600" />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.users.length > 0 && (
                <div className="p-2">
                  <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Users className="w-3 h-3 text-purple-600" />
                    <span>{t('search.usersGroup', { count: results.users.length })}</span>
                  </div>
                  <div className="space-y-0.5">
                    {results.users.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelect(item)}
                        className="w-full px-2.5 py-2 rounded-xl hover:bg-sky-50/70 text-left flex items-center justify-between gap-2 transition cursor-pointer group"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800 truncate group-hover:text-sky-700">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">{item.subtitle}</p>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200 shrink-0">
                          {item.badge}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
