import React, { useState, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Building2,
  Briefcase,
  ShieldAlert,
  Search,
  Download,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Activity,
  Lock,
  FileText,
  X,
  Server,
  Info,
  Loader2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  type AuditCategory,
  type AuditLogEntry,
  type AuditSeverity,
} from '../../data/mockRecruitmentData';
import {
  getSystemUsers,
  getDepartments,
  getAuditLogs,
  getPortalSettings,
  getHrVacancies,
  getHrApplications,
  appendAuditLog,
  fetchAuditApplicantLocation,
  type AuditApplicantLocationDto,
} from '../../utils/portalStorage';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useMaintenance } from '../../contexts/useMaintenance';
import { translateRoleLabel, translateSeverity } from '../../i18n/helpers';
import { TablePagination } from '../../components/common/TablePagination';
import { AuditApplicantLocationMap } from '../../components/admin/AuditApplicantLocationMap';
import { MaintenanceControlPanel } from '../../components/admin/MaintenanceControlPanel';
import type { UserRole } from '../../types';

const ROLE_BADGE_CLASS: Record<UserRole, string> = {
  ADMIN: 'bg-purple-50 text-purple-700 border-purple-200',
  HR: 'bg-sky-50 text-sky-700 border-sky-200',
  DIRECTOR: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  APPLICANT: 'bg-slate-100 text-slate-700 border-slate-200',
};

const SEVERITY_BADGE: Record<AuditSeverity, { bg: string; text: string; dot: string }> = {
  INFO: { bg: 'bg-sky-50 border-sky-200', text: 'text-sky-700', dot: 'bg-sky-500' },
  WARNING: { bg: 'bg-amber-50 border-amber-200', text: 'text-amber-800', dot: 'bg-amber-500' },
  CRITICAL: { bg: 'bg-rose-50 border-rose-200', text: 'text-rose-700', dot: 'bg-rose-500' },
};

const CATEGORY_KEY_MAP: Record<AuditCategory, string> = {
  AUTH: 'admin.categories.AUTH',
  RECRUITMENT: 'admin.categories.RECRUITMENT',
  USER_ADMIN: 'admin.categories.USER_ADMIN',
  SYSTEM: 'admin.categories.SYSTEM',
};

export const AdminDashboard: React.FC = () => {
  const { currentUser } = useAuth();
  const { t } = useLanguage();
  const { status: maintenanceStatus } = useMaintenance();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | AuditCategory>('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null);
  const [applicantLocation, setApplicantLocation] = useState<AuditApplicantLocationDto | null>(null);
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);
  const activeInspectLogIdRef = useRef<string | null>(null);
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  const handleInspectLog = async (log: AuditLogEntry) => {
    activeInspectLogIdRef.current = log.id;
    setSelectedLog(log);
    setApplicantLocation(null);
    setIsLoadingLocation(true);

    try {
      const loc = await fetchAuditApplicantLocation(log.id);
      if (activeInspectLogIdRef.current === log.id) {
        setApplicantLocation(loc.hasLocation ? loc : null);
      }
    } catch {
      if (activeInspectLogIdRef.current === log.id) {
        setApplicantLocation(null);
      }
    } finally {
      if (activeInspectLogIdRef.current === log.id) {
        setIsLoadingLocation(false);
      }
    }
  };

  const handleCloseInspect = () => {
    activeInspectLogIdRef.current = null;
    setSelectedLog(null);
    setApplicantLocation(null);
    setIsLoadingLocation(false);
  };

  const systemUsers = useMemo(() => getSystemUsers(), []);
  const departments = useMemo(() => getDepartments(), []);
  const portalSettings = useMemo(() => getPortalSettings(), []);
  const vacancies = useMemo(() => getHrVacancies(), []);
  const applications = useMemo(() => getHrApplications(), []);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() => getAuditLogs());

  const activitySeries = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const map = new Map<string, { day: string; applications: number; reviews: number }>();
    days.forEach((d) => map.set(d, { day: d, applications: 0, reviews: 0 }));

    applications.forEach((app) => {
      const dt = new Date(app.appliedDate);
      const label = Number.isNaN(dt.getTime())
        ? days[0]
        : days[(dt.getDay() + 6) % 7];
      const bucket = map.get(label);
      if (bucket) {
        bucket.applications += 1;
        if (app.status !== 'Submitted') bucket.reviews += 1;
      }
    });

    auditLogs.forEach((log) => {
      if (log.category === 'RECRUITMENT' || log.category === 'AUTH') {
        const dt = new Date(log.timestamp);
        const label = Number.isNaN(dt.getTime())
          ? days[0]
          : days[(dt.getDay() + 6) % 7];
        const bucket = map.get(label);
        if (bucket) bucket.reviews += 1;
      }
    });

    return days.map((d) => map.get(d)!);
  }, [applications, auditLogs]);

  const metrics = useMemo(() => {
    const activeUsers = systemUsers.filter((u) => u.status === 'Active').length;
    const suspendedUsers = systemUsers.filter((u) => u.status === 'Suspended').length;
    const activeDepts = departments.filter((d) => d.status === 'Active').length;
    const publishedVacancies = vacancies.filter((v) => v.status === 'PUBLISHED').length;
    const flaggedEvents = auditLogs.filter(
      (l) => l.severity === 'WARNING' || l.severity === 'CRITICAL'
    ).length;

    return {
      totalUsers: systemUsers.length,
      activeUsers,
      suspendedUsers,
      activeDepts,
      totalDepts: departments.length,
      publishedVacancies,
      totalAuditLogs: auditLogs.length,
      flaggedEvents,
    };
  }, [systemUsers, departments, vacancies, auditLogs]);

  const roleBreakdown = useMemo(() => {
    const roles: { role: UserRole; label: string; color: string }[] = [
      { role: 'APPLICANT', label: t('admin.dash.roleLabels.APPLICANT'), color: 'bg-sky-600' },
      { role: 'HR', label: t('admin.dash.roleLabels.HR'), color: 'bg-emerald-500' },
      { role: 'DIRECTOR', label: t('admin.dash.roleLabels.DIRECTOR'), color: 'bg-indigo-600' },
      { role: 'ADMIN', label: t('admin.dash.roleLabels.ADMIN'), color: 'bg-purple-600' },
    ];
    return roles.map((item) => {
      const count = systemUsers.filter((u) => u.role === item.role).length;
      const pct = Math.round((count / Math.max(1, systemUsers.length)) * 100);
      return { ...item, count, pct };
    });
  }, [systemUsers, t]);

  const filteredLogs = useMemo(() => {
    return auditLogs.filter((log) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        log.actorName.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q) ||
        log.target.toLowerCase().includes(q) ||
        log.ipAddress.toLowerCase().includes(q);
      const matchesCat = selectedCategory === 'ALL' || log.category === selectedCategory;
      return matchesSearch && matchesCat;
    });
  }, [auditLogs, searchQuery, selectedCategory]);

  const totalAuditPages = Math.max(1, Math.ceil(filteredLogs.length / rowsPerPage));
  const safeAuditPage = Math.min(currentPage, totalAuditPages);
  const paginatedLogs = useMemo(() => {
    const startIdx = (safeAuditPage - 1) * rowsPerPage;
    return filteredLogs.slice(startIdx, startIdx + rowsPerPage);
  }, [filteredLogs, safeAuditPage, rowsPerPage]);

  const handleExportCsv = () => {
    const headers = ['ID', 'Timestamp', 'Actor', 'Role', 'Category', 'Severity', 'Action', 'Target', 'IP'];
    const rows = filteredLogs.map((l) => [
      l.id,
      l.timestamp,
      `"${l.actorName}"`,
      l.actorRole,
      l.category,
      l.severity,
      `"${l.action}"`,
      `"${l.target}"`,
      l.ipAddress,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'edl_portal_audit_logs.csv';
    a.click();
    URL.revokeObjectURL(url);

    const updatedLogs = appendAuditLog({
      actorName: currentUser?.name || 'System Admin',
      actorRole: currentUser?.role || 'ADMIN',
      action: 'Exported Audit Trail CSV',
      target: `${filteredLogs.length} Audit Records`,
      category: 'SYSTEM',
      severity: 'INFO',
      details: `Exported filtered system audit logs (${selectedCategory}).`,
    });
    setAuditLogs(updatedLogs);

    setExportMessage(t('admin.dash.exportToast', { count: filteredLogs.length }));
    setTimeout(() => setExportMessage(null), 4000);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* 1. Header & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              {t('admin.dash.title')}
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {t('admin.dash.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <Link
            to="/admin/users"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-2xs transition"
          >
            <Users className="w-3.5 h-3.5" />
            <span>{t('admin.dash.manageUsersBtn')}</span>
          </Link>
          <Link
            to="/admin/departments"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-2xs transition"
          >
            <Building2 className="w-3.5 h-3.5 text-slate-500" />
            <span>{t('admin.dash.divisionsBtn')}</span>
          </Link>
        </div>
      </div>

      {/* Export toast */}
      {exportMessage && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl px-4 py-3 flex items-center justify-between text-xs font-semibold shadow-2xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{exportMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setExportMessage(null)}
            className="p-1 rounded-lg hover:bg-emerald-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 2. Top 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="group interactive-tile bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              {t('admin.dash.kpiAccountsTitle')}
            </span>
            <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900">{metrics.totalUsers}</div>
          <p className="text-xs text-slate-500 mt-1">
            <span className="text-emerald-600 font-semibold">
              {t('admin.dash.kpiAccountsActive', { count: metrics.activeUsers })}
            </span>{' '}
            •{' '}
            <span className="text-rose-600 font-semibold">
              {t('admin.dash.kpiAccountsSuspended', { count: metrics.suspendedUsers })}
            </span>
          </p>
        </div>

        <div className="group interactive-tile tile-indigo bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              {t('admin.dash.kpiDivisionsTitle')}
            </span>
            <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900">{metrics.activeDepts}</div>
          <p className="text-xs text-slate-500 mt-1">
            {t('admin.dash.kpiDivisionsSub', {
              active: metrics.activeDepts,
              total: metrics.totalDepts,
            })}
          </p>
        </div>

        <div className="group interactive-tile tile-emerald bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              {t('admin.dash.kpiVacanciesTitle')}
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
              <Briefcase className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900">{metrics.publishedVacancies}</div>
          <p className="text-xs text-slate-500 mt-1">
            {t('admin.dash.kpiVacanciesSub', { cycle: portalSettings.recruitmentCycle })}
          </p>
        </div>

        <div className="group interactive-tile tile-amber bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              {t('admin.dash.kpiAuditTitle')}
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900">{metrics.totalAuditLogs}</div>
          <p className="text-xs text-slate-500 mt-1">
            <span className="text-amber-700 font-semibold">
              {t('admin.dash.kpiAuditFlagged', { count: metrics.flaggedEvents })}
            </span>{' '}
            {t('admin.dash.kpiAuditAttn')}
          </p>
        </div>
      </div>

      {/* 3. Analytics Chart + Role Distribution & System Health */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Weekly Portal Activity Chart */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Activity className="w-4 h-4 text-sky-600" />
                <span>{t('admin.dash.chartTitle')}</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {t('admin.dash.chartSubtitle')}
              </p>
            </div>
            <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600">
              {t('admin.dash.chartBadge')}
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={activitySeries}
                margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                    boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                <Bar
                  dataKey="submissions"
                  name={t('admin.dash.chartSeriesApplications')}
                  fill="#0284c7"
                  radius={[6, 6, 0, 0]}
                  barSize={20}
                />
                <Bar
                  dataKey="reviews"
                  name={t('admin.dash.chartSeriesReviews')}
                  fill="#6366f1"
                  radius={[6, 6, 0, 0]}
                  barSize={20}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right: Role Breakdown + System Health */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">{t('admin.dash.roleDistTitle')}</h2>
              <Link
                to="/admin/users"
                className="text-xs font-semibold text-sky-600 hover:text-sky-700 inline-flex items-center gap-1"
              >
                <span>{t('admin.dash.viewAll')}</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            <div className="space-y-3">
              {roleBreakdown.map((item) => (
                <div key={item.role} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">{item.label}</span>
                    <span className="text-slate-500 font-medium">
                      {item.count} ({item.pct}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-2 rounded-full ${item.color}`}
                      style={{ width: `${item.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Server className="w-4 h-4 text-sky-600" />
              <span>{t('admin.dash.servicesTitle')}</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div className="interactive-tile-subtle tile-emerald p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
                <span className="text-slate-600 font-medium flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-emerald-600" />
                  {t('admin.dash.portalModeLabel')}
                </span>
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                    maintenanceStatus.maintenanceMode || portalSettings.maintenanceMode
                      ? 'text-rose-700 bg-rose-50 border-rose-200'
                      : maintenanceStatus.state === 'SCHEDULED'
                        ? 'text-amber-800 bg-amber-50 border-amber-200'
                        : 'text-emerald-700 bg-emerald-50 border-emerald-200'
                  }`}
                >
                  {maintenanceStatus.maintenanceMode || portalSettings.maintenanceMode
                    ? t('admin.dash.modeMaintenance')
                    : maintenanceStatus.state === 'SCHEDULED'
                      ? 'Scheduled'
                      : t('admin.dash.modeOnline')}
                </span>
              </div>
              <div className="interactive-tile-subtle p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
                <span className="text-slate-600 font-medium flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-sky-600" />
                  {t('admin.dash.maxPdfLabel')}
                </span>
                <span className="text-[11px] font-bold text-slate-700 bg-white px-2 py-0.5 rounded-full border border-slate-200">
                  {t('admin.dash.mbUnit', { count: portalSettings.maxUploadSizeMb })}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3B. Scheduled & Emergency Maintenance Mode Control Center */}
      <MaintenanceControlPanel />

      {/* 4. System Audit Logs Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">{t('admin.dash.auditTrailTitle')}</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {t('admin.dash.auditTrailSubtitle')}
            </p>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition cursor-pointer self-start md:self-auto"
          >
            <Download className="w-3.5 h-3.5 text-sky-600" />
            <span>{t('admin.dash.exportCsvBtn')}</span>
          </button>
        </div>

        {/* Search & Category Filter */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder={t('admin.dash.searchPlaceholder')}
              className="w-full pl-10 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white text-slate-800"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(['ALL', 'RECRUITMENT', 'USER_ADMIN', 'AUTH', 'SYSTEM'] as const).map((cat) => {
              const isActive = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat);
                    setCurrentPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    isActive
                      ? 'bg-slate-900 text-white shadow-2xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
                  }`}
                >
                  {cat === 'ALL' ? t('admin.dash.allEventsTab') : t(CATEGORY_KEY_MAP[cat])}
                </button>
              );
            })}
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] tracking-wider">
                <th className="py-3 px-4 font-bold">{t('admin.dash.colTimestamp')}</th>
                <th className="py-3 px-4 font-bold">{t('admin.dash.colActor')}</th>
                <th className="py-3 px-4 font-bold">{t('admin.dash.colActionTarget')}</th>
                <th className="py-3 px-4 font-bold">{t('admin.dash.colCategory')}</th>
                <th className="py-3 px-4 font-bold">{t('admin.dash.colSeverity')}</th>
                <th className="py-3 px-4 font-bold text-right">{t('admin.dash.colIp')}</th>
                <th className="py-3 px-4 font-bold text-right">Info</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedLogs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    {t('admin.dash.emptyAudit')}
                  </td>
                </tr>
              ) : (
                paginatedLogs.map((log) => {
                  const sev = SEVERITY_BADGE[log.severity];
                  return (
                    <tr
                      key={log.id}
                      onClick={() => void handleInspectLog(log)}
                      className="hover:bg-sky-50/40 transition cursor-pointer"
                    >
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                        {log.timestamp}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-800">{log.actorName}</span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                              ROLE_BADGE_CLASS[log.actorRole]
                            }`}
                          >
                            {translateRoleLabel(t, log.actorRole)}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">{log.action}</p>
                        <p className="text-[11px] text-slate-500">{log.target}</p>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold text-[11px]">
                          {t(CATEGORY_KEY_MAP[log.category])}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${sev.bg} ${sev.text}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${sev.dot}`} />
                          {translateSeverity(t, log.severity)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-[11px] text-slate-500 whitespace-nowrap">
                        {log.ipAddress}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleInspectLog(log);
                          }}
                          title="Inspect audit details & applicant location"
                          aria-label={`Inspect audit entry ${log.id}`}
                          className="inline-flex items-center justify-center p-1.5 rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-sky-700 hover:border-sky-300 hover:bg-sky-50 transition cursor-pointer"
                        >
                          <Info className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <TablePagination
          totalItems={filteredLogs.length}
          currentPage={safeAuditPage}
          rowsPerPage={rowsPerPage}
          onPageChange={setCurrentPage}
          onRowsPerPageChange={(nextRows) => {
            setRowsPerPage(nextRows);
            setCurrentPage(1);
          }}
        />
      </div>

      {/* Audit Event Inspector Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-mono font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                    {selectedLog.id.toUpperCase()}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                      SEVERITY_BADGE[selectedLog.severity].bg
                    } ${SEVERITY_BADGE[selectedLog.severity].text}`}
                  >
                    {selectedLog.severity === 'CRITICAL' && (
                      <AlertTriangle className="w-3 h-3" />
                    )}
                    {translateSeverity(t, selectedLog.severity)}
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900 mt-1.5">{selectedLog.action}</h3>
              </div>
              <button
                type="button"
                onClick={handleCloseInspect}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-50 rounded-2xl border border-slate-200/80 p-4 space-y-2.5 text-xs">
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">{t('admin.dash.modalTimestamp')}</span>
                <span className="font-mono font-semibold text-slate-800">{selectedLog.timestamp}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">{t('admin.dash.modalActor')}</span>
                <span className="font-semibold text-slate-800">
                  {selectedLog.actorName} ({translateRoleLabel(t, selectedLog.actorRole)})
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">{t('admin.dash.modalTarget')}</span>
                <span className="font-semibold text-slate-800 text-right">{selectedLog.target}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">{t('admin.dash.modalSourceIp')}</span>
                <span className="font-mono font-semibold text-slate-800">{selectedLog.ipAddress}</span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-sky-50/70 border border-sky-200/70 text-xs text-slate-700 leading-relaxed">
              <strong className="text-sky-900 block mb-0.5">{t('admin.dash.modalDetailsTitle')}</strong>
              {selectedLog.details}
            </div>

            {isLoadingLocation && (
              <div className="flex items-center gap-2 text-[11px] text-slate-500 px-1">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-600" />
                <span>Checking applicant map location...</span>
              </div>
            )}

            {!isLoadingLocation && applicantLocation?.hasLocation && (
              <AuditApplicantLocationMap location={applicantLocation} />
            )}

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={handleCloseInspect}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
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
