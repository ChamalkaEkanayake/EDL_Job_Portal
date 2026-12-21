import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  CheckCircle2,
  XCircle,
  Users,
  ArrowRight,
  Award,
  FileCheck2,
  Building2,
  X,
  BarChart3,
  ShieldCheck,
  History,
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
  getHrApplications,
  getAuditLogs,
  recordDirectorBoardDecisions,
  type BoardDecisionType,
} from '../../utils/portalStorage';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import type { HrApplication } from '../../types';
import { DirectorEvaluationModal } from '../../components/director/DirectorEvaluationModal';

export const DirectorDashboardPage: React.FC = () => {
  const { currentUser } = useAuth();
  const { t } = useLanguage();
  const [applications, setApplications] = useState<HrApplication[]>(() => getHrApplications());
  const [auditRefreshTick, setAuditRefreshTick] = useState(0);
  const [selectedApp, setSelectedApp] = useState<HrApplication | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 4500);
  };

  const metrics = useMemo(() => {
    const awaitingBoard = applications.filter(
      (a) => a.status === 'Forwarded to Director Board'
    ).length;
    const hrShortlisted = applications.filter((a) => a.status === 'Shortlisted').length;
    const approved = applications.filter((a) => a.status === 'Approved').length;
    const rejected = applications.filter((a) => a.status === 'Rejected').length;
    return { awaitingBoard, hrShortlisted, approved, rejected };
  }, [applications]);

  const pendingBoardQueue = useMemo(() => {
    return applications
      .filter((a) => a.status === 'Forwarded to Director Board')
      .sort((a, b) => {
        if ((b.experienceYears || 0) !== (a.experienceYears || 0)) {
          return (b.experienceYears || 0) - (a.experienceYears || 0);
        }
        return (a.appliedDate || '').localeCompare(b.appliedDate || '');
      });
  }, [applications]);

  const recentBoardActivity = useMemo(() => {
    return getAuditLogs()
      .filter((log) => log.actorRole === 'DIRECTOR' || log.action.toLowerCase().includes('board'))
      .slice(0, 5);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auditRefreshTick]);

  const divisionChartData = useMemo(() => {
    const map = new Map<
      string,
      { division: string; pending: number; approved: number; rejected: number }
    >();
    applications.forEach((app) => {
      if (
        app.status !== 'Forwarded to Director Board' &&
        app.status !== 'Approved' &&
        app.status !== 'Rejected'
      ) {
        return;
      }
      const shortDiv = app.department.replace(' Division', '');
      const entry = map.get(shortDiv) || {
        division: shortDiv,
        pending: 0,
        approved: 0,
        rejected: 0,
      };
      if (app.status === 'Forwarded to Director Board') entry.pending += 1;
      if (app.status === 'Approved') entry.approved += 1;
      if (app.status === 'Rejected') entry.rejected += 1;
      map.set(shortDiv, entry);
    });
    return Array.from(map.values());
  }, [applications]);

  const handleBoardDecision = (
    applicationId: string,
    decision: BoardDecisionType,
    boardRemarks: string
  ) => {
    const target = applications.find((a) => a.id === applicationId);
    const updated = recordDirectorBoardDecisions({
      applicationIds: [applicationId],
      decision,
      boardRemarks,
      actorName: currentUser?.name || 'Director Board Member',
      actorRole: currentUser?.role || 'DIRECTOR',
    });
    setApplications(updated);
    setAuditRefreshTick((n) => n + 1);

    if (target) {
      const decisionLabel =
        decision === 'Approved'
          ? t('director.modal.decisions.approved')
          : decision === 'Rejected'
          ? t('director.modal.decisions.rejected')
          : t('director.modal.decisions.returned');
      showToast(
        t('director.decisionToast', {
          decision: decisionLabel,
          name: target.candidateName,
          ref: target.referenceNo,
        })
      );
    }
    setSelectedApp(null);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* 1. Executive Header Banner — EDL Navy Theme */}
      <div className="relative overflow-hidden rounded-2xl bg-[#07203b] border border-slate-700/60 p-6 md:p-8 text-white shadow-md">
        <div className="absolute top-0 right-0 -mt-6 -mr-6 w-64 h-64 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-32 -mb-8 w-48 h-48 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-950/80 border border-sky-400/30 text-sky-300 text-xs font-semibold tracking-wide">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
              <span>{t('director.portalBadge')}</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
              {t('director.portalTitle')}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              {t('director.portalSubtitle')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto shrink-0">
            <Link
              to="/director/shortlisted"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold shadow-xs transition"
            >
              <Users className="w-3.5 h-3.5" />
              <span>{t('director.shortlistedQueueBtn')}</span>
              {metrics.awaitingBoard > 0 && (
                <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-[#07203b] text-white text-[10px]">
                  {metrics.awaitingBoard}
                </span>
              )}
            </Link>
            <Link
              to="/director/approvals"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-semibold transition"
            >
              <FileCheck2 className="w-3.5 h-3.5 text-amber-300" />
              <span>{t('director.approvalsLedgerBtn')}</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl px-4 py-3 flex items-center justify-between gap-3 text-xs font-semibold shadow-2xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{toast}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="p-1 rounded-lg hover:bg-emerald-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 2. KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          className={`group interactive-tile tile-purple p-5 rounded-2xl border shadow-2xs ${
            metrics.awaitingBoard > 0
              ? 'bg-purple-50/50 border-purple-200'
              : 'bg-white border-slate-200/90'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              {t('director.awaitingBoard')}
            </span>
            <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-purple-800">{metrics.awaitingBoard}</div>
          <p className="text-[11px] text-purple-900/70 mt-1">
            {t('director.awaitingBoardSub')}
          </p>
        </div>

        <div className="group interactive-tile bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              {t('director.hrPool')}
            </span>
            <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900">{metrics.hrShortlisted}</div>
          <p className="text-[11px] text-slate-500 mt-1">{t('director.hrPoolSub')}</p>
        </div>

        <div className="group interactive-tile tile-emerald bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              {t('director.boardApproved')}
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-emerald-700">{metrics.approved}</div>
          <p className="text-[11px] text-slate-500 mt-1">{t('director.boardApprovedSub')}</p>
        </div>

        <div className="group interactive-tile tile-rose bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              {t('director.boardRejected')}
            </span>
            <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
              <XCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900">{metrics.rejected}</div>
          <p className="text-[11px] text-slate-500 mt-1">{t('director.boardRejectedSub')}</p>
        </div>
      </div>

      {/* 3. Division Chart & Priority Board Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Chart */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 flex flex-col justify-between">
          <div className="mb-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-sky-600" />
              <span>{t('director.divisionOverview')}</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {t('director.divisionOverviewSub')}
            </p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={divisionChartData}
                margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="division"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                <Bar
                  dataKey="pending"
                  name={t('director.awaitingBoard')}
                  fill="#7c3aed"
                  radius={[6, 6, 0, 0]}
                  barSize={18}
                />
                <Bar
                  dataKey="approved"
                  name={t('common.approved')}
                  fill="#10b981"
                  radius={[6, 6, 0, 0]}
                  barSize={18}
                />
                <Bar
                  dataKey="rejected"
                  name={t('common.rejected')}
                  fill="#f43f5e"
                  radius={[6, 6, 0, 0]}
                  barSize={18}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right: Priority Board Dockets */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {t('director.priorityDockets')}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {t('director.priorityDocketsSub')}
              </p>
            </div>
            <Link
              to="/director/shortlisted"
              className="text-xs font-semibold text-sky-600 hover:text-sky-700 inline-flex items-center gap-1 shrink-0"
            >
              <span>{t('director.fullQueue')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {pendingBoardQueue.length === 0 ? (
            <div className="py-12 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              <CheckCircle2 className="w-9 h-9 text-emerald-500 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-800">{t('director.allDocketsReviewed')}</p>
              <p className="text-xs text-slate-500 mt-1">
                {t('director.noCandidatesWaiting')}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {pendingBoardQueue.map((app) => {
                return (
                  <div
                    key={app.id}
                    className="interactive-tile-subtle p-4 rounded-2xl border border-slate-200/90 bg-slate-50/60 hover:bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-mono font-bold text-sky-700 bg-sky-50 border border-sky-200/70 px-2 py-0.5 rounded-md">
                          {app.referenceNo}
                        </span>
                        {app.meritRank && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                            {t('director.rankLabel', { rank: app.meritRank })}
                          </span>
                        )}
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                          {t('director.expDocsSummary', {
                            years: app.experienceYears,
                            docs: app.documents.length,
                          })}
                        </span>
                      </div>

                      <h3 className="text-sm font-bold text-slate-900 truncate">
                        {app.candidateName}
                      </h3>
                      <p className="text-xs text-slate-600 flex items-center gap-1.5 truncate">
                        <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          {app.jobTitle} • <strong>{app.department}</strong>
                        </span>
                      </p>
                      {app.hrRemarks && (
                        <p className="text-[11px] text-slate-500 line-clamp-1">
                          {t('director.hrMemoPrefix', { remarks: app.hrRemarks })}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedApp(app)}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-2xs transition cursor-pointer shrink-0"
                    >
                      <span>{t('director.inspectDecide')}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 4. Recent Board Governance Activity */}
      {recentBoardActivity.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <History className="w-4 h-4 text-sky-600" />
              <span>{t('director.recentBoardLog')}</span>
            </h2>
            <Link
              to="/director/approvals"
              className="text-xs font-semibold text-sky-600 hover:text-sky-700"
            >
              {t('director.approvalsLedgerBtn')} →
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {recentBoardActivity.map((log) => (
              <div
                key={log.id}
                className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-slate-800">
                    {log.action} — <span className="text-sky-700">{log.target}</span>
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">{log.details}</p>
                </div>
                <div className="text-[11px] text-slate-400 shrink-0 sm:text-right">
                  <span className="font-medium text-slate-600 block">{log.actorName}</span>
                  <span>{log.timestamp}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Evaluation Modal */}
      <DirectorEvaluationModal
        application={selectedApp}
        onClose={() => setSelectedApp(null)}
        onDecision={handleBoardDecision}
        onToast={showToast}
      />
    </div>
  );
};
