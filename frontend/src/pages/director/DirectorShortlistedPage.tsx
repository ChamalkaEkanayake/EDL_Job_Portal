import React, { useState, useMemo } from 'react';
import {
  Search,
  Award,
  FileCheck2,
  CheckCircle2,
  X,
  Eye,
  Clock,
  CheckSquare,
  Square,
  AlertTriangle,
} from 'lucide-react';
import {
  getHrApplications,
  recordDirectorBoardDecisions,
  type BoardDecisionType,
} from '../../utils/portalStorage';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { translateApplicationStatus } from '../../i18n/helpers';
import type { HrApplication } from '../../types';
import { DirectorEvaluationModal } from '../../components/director/DirectorEvaluationModal';

type QueueTab = 'AWAITING_BOARD' | 'HR_SHORTLISTED' | 'ALL_BOARD_STAGE';

export const DirectorShortlistedPage: React.FC = () => {
  const { currentUser } = useAuth();
  const { t } = useLanguage();
  const [applications, setApplications] = useState<HrApplication[]>(() => getHrApplications());
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('ALL');
  const [selectedJobCode, setSelectedJobCode] = useState('ALL');
  const [activeTab, setActiveTab] = useState<QueueTab>('AWAITING_BOARD');
  const [selectedApp, setSelectedApp] = useState<HrApplication | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isBatchConfirmOpen, setIsBatchConfirmOpen] = useState(false);
  const [batchRemarks, setBatchRemarks] = useState(
    t('director.shortlisted.batchRemarksDefault')
  );
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 4500);
  };

  const departments = useMemo(() => {
    const depts = Array.from(new Set(applications.map((a) => a.department)));
    return ['ALL', ...depts];
  }, [applications]);

  const vacanciesList = useMemo(() => {
    const map = new Map<string, string>();
    applications.forEach((a) => {
      if (!map.has(a.jobCode)) map.set(a.jobCode, `${a.jobCode} — ${a.jobTitle}`);
    });
    return [{ code: 'ALL', label: t('director.shortlisted.allPositions') }, ...Array.from(map.entries()).map(([code, label]) => ({ code, label }))];
  }, [applications, t]);

  const counts = useMemo(() => {
    const awaiting = applications.filter(
      (a) => a.status === 'Forwarded to Director Board'
    ).length;
    const hrPool = applications.filter((a) => a.status === 'Shortlisted').length;
    const allStage = applications.filter(
      (a) =>
        a.status === 'Forwarded to Director Board' ||
        a.status === 'Shortlisted' ||
        a.status === 'Approved' ||
        a.status === 'Rejected'
    ).length;
    return { awaiting, hrPool, allStage };
  }, [applications]);

  const filteredList = useMemo(() => {
    return applications
      .filter((app) => {
        const matchesTab =
          activeTab === 'AWAITING_BOARD'
            ? app.status === 'Forwarded to Director Board'
            : activeTab === 'HR_SHORTLISTED'
            ? app.status === 'Shortlisted'
            : app.status === 'Forwarded to Director Board' ||
              app.status === 'Shortlisted' ||
              app.status === 'Approved' ||
              app.status === 'Rejected';

        if (!matchesTab) return false;

        const q = searchQuery.trim().toLowerCase();
        const matchesSearch =
          !q ||
          app.candidateName.toLowerCase().includes(q) ||
          app.referenceNo.toLowerCase().includes(q) ||
          app.candidateNic.toLowerCase().includes(q) ||
          app.jobTitle.toLowerCase().includes(q);

        const matchesDept =
          selectedDepartment === 'ALL' || app.department === selectedDepartment;

        const matchesVac =
          selectedJobCode === 'ALL' || app.jobCode === selectedJobCode;

        return matchesSearch && matchesDept && matchesVac;
      })
      .sort(
        (a, b) =>
          (b.examMarks || 0) + (b.interviewMarks || 0) - ((a.examMarks || 0) + (a.interviewMarks || 0))
      );
  }, [applications, activeTab, searchQuery, selectedDepartment, selectedJobCode]);

  const selectableIds = useMemo(
    () =>
      filteredList
        .filter((a) => a.status === 'Forwarded to Director Board')
        .map((a) => a.id),
    [filteredList]
  );

  const allSelectableChecked =
    selectableIds.length > 0 && selectableIds.every((id) => selectedIds.includes(id));

  const toggleSelectId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (allSelectableChecked) {
      setSelectedIds((prev) => prev.filter((id) => !selectableIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...selectableIds])));
    }
  };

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
    setSelectedIds((prev) => prev.filter((id) => id !== applicationId));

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

  const handleBatchApprove = () => {
    if (selectedIds.length === 0) return;
    const count = selectedIds.length;
    const updated = recordDirectorBoardDecisions({
      applicationIds: selectedIds,
      decision: 'Approved',
      boardRemarks:
        batchRemarks.trim() ||
        t('director.shortlisted.batchRemarksFallback'),
      actorName: currentUser?.name || 'Director Board Member',
      actorRole: currentUser?.role || 'DIRECTOR',
    });
    setApplications(updated);
    setSelectedIds([]);
    setIsBatchConfirmOpen(false);
    showToast(t('director.shortlisted.batchToast', { count }));
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {t('director.shortlistedTitle')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {t('director.shortlistedSubtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={() => setIsBatchConfirmOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>
                {t('director.batchApproveBtn')} ({selectedIds.length})
              </span>
            </button>
          )}
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-purple-50 border border-purple-200 text-xs font-bold text-purple-800">
            <Clock className="w-3.5 h-3.5" />
            <span>
              {counts.awaiting} {t('director.pendingBadge')}
            </span>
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

      {/* Search & Filter Controls */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="relative md:col-span-6">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('director.shortlisted.searchPlaceholder')}
              className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white text-slate-800"
            />
          </div>

          <select
            value={selectedDepartment}
            onChange={(e) => setSelectedDepartment(e.target.value)}
            className="md:col-span-3 px-3.5 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-700 font-medium cursor-pointer"
          >
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept === 'ALL' ? t('director.shortlisted.allDivisions') : dept}
              </option>
            ))}
          </select>

          <select
            value={selectedJobCode}
            onChange={(e) => setSelectedJobCode(e.target.value)}
            className="md:col-span-3 px-3.5 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-700 font-medium cursor-pointer"
          >
            {vacanciesList.map((v) => (
              <option key={v.code} value={v.code}>
                {v.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-1">
          {(
            [
              { id: 'AWAITING_BOARD', label: t('director.shortlisted.tabs.awaiting'), count: counts.awaiting },
              { id: 'HR_SHORTLISTED', label: t('director.shortlisted.tabs.hrPool'), count: counts.hrPool },
              { id: 'ALL_BOARD_STAGE', label: t('director.shortlisted.tabs.allStage'), count: counts.allStage },
            ] as const
          ).map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                    isActive ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Candidate Merit Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] tracking-wider">
                <th className="py-3.5 pl-5 pr-2 w-10">
                  {selectableIds.length > 0 && (
                    <button
                      type="button"
                      onClick={toggleSelectAll}
                      className="text-slate-500 hover:text-slate-800 cursor-pointer"
                      title={t('director.shortlisted.table.selectAllTitle')}
                    >
                      {allSelectableChecked ? (
                        <CheckSquare className="w-4 h-4 text-sky-600" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </button>
                  )}
                </th>
                <th className="py-3.5 px-4 font-bold">{t('director.shortlisted.table.candidateRef')}</th>
                <th className="py-3.5 px-4 font-bold">{t('director.shortlisted.table.positionDivision')}</th>
                <th className="py-3.5 px-4 font-bold text-center">{t('director.shortlisted.table.exam')}</th>
                <th className="py-3.5 px-4 font-bold text-center">{t('director.shortlisted.table.interview')}</th>
                <th className="py-3.5 px-4 font-bold text-center">{t('director.shortlisted.table.meritScore')}</th>
                <th className="py-3.5 px-4 font-bold">{t('director.shortlisted.table.status')}</th>
                <th className="py-3.5 px-5 font-bold text-right">{t('director.shortlisted.table.action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredList.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    {t('director.shortlisted.table.empty')}
                  </td>
                </tr>
              ) : (
                filteredList.map((app) => {
                  const total = (app.examMarks || 0) + (app.interviewMarks || 0);
                  const pct = Math.min(100, Math.round((total / 200) * 100));
                  const canDecide = app.status === 'Forwarded to Director Board';
                  const isChecked = selectedIds.includes(app.id);
                  return (
                    <tr
                      key={app.id}
                      className={`transition ${
                        isChecked ? 'bg-sky-50/50' : 'hover:bg-slate-50/70'
                      }`}
                    >
                      <td className="py-3.5 pl-5 pr-2">
                        {canDecide ? (
                          <button
                            type="button"
                            onClick={() => toggleSelectId(app.id)}
                            className="text-slate-400 hover:text-sky-600 cursor-pointer"
                          >
                            {isChecked ? (
                              <CheckSquare className="w-4 h-4 text-sky-600" />
                            ) : (
                              <Square className="w-4 h-4" />
                            )}
                          </button>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded">
                              {app.referenceNo}
                            </span>
                            {app.meritRank && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded">
                                <Award className="w-3 h-3" />#{app.meritRank}
                              </span>
                            )}
                          </div>
                          <p className="font-bold text-slate-900">{app.candidateName}</p>
                          <p className="text-[11px] text-slate-500">
                            {t('director.shortlisted.table.nicExp', {
                              nic: app.candidateNic,
                              years: app.experienceYears,
                            })}
                          </p>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-800">{app.jobTitle}</p>
                        <p className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                          <span>{app.department}</span>
                          <span>•</span>
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                            <FileCheck2 className="w-3 h-3" />
                            {t('director.shortlisted.table.docsCount', { count: app.documents.length })}
                          </span>
                        </p>
                      </td>

                      <td className="py-3.5 px-4 text-center font-bold text-slate-700">
                        {app.examMarks ?? '—'}
                      </td>

                      <td className="py-3.5 px-4 text-center font-bold text-slate-700">
                        {app.interviewMarks ?? '—'}
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        {total > 0 ? (
                          <div className="inline-flex flex-col items-center gap-1">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-[#07203b] text-white font-black text-xs">
                              {total}/200
                            </span>
                            <div className="w-16 h-1.5 rounded-full bg-slate-200 overflow-hidden">
                              <div
                                className="h-full bg-emerald-500"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400 font-semibold">—</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${
                            app.status === 'Approved'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : app.status === 'Rejected'
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : app.status === 'Forwarded to Director Board'
                              ? 'bg-purple-50 text-purple-700 border-purple-200'
                              : 'bg-sky-50 text-sky-700 border-sky-200'
                          }`}
                        >
                          {translateApplicationStatus(t, app.status)}
                        </span>
                      </td>

                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedApp(app)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                            canDecide
                              ? 'bg-sky-600 hover:bg-sky-700 text-white shadow-2xs'
                              : 'border border-slate-200 hover:bg-slate-50 text-slate-700'
                          }`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>
                            {canDecide
                              ? t('director.shortlisted.table.reviewDecide')
                              : t('director.shortlisted.table.viewDossier')}
                          </span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Batch Ratification Modal */}
      {isBatchConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {t('director.shortlisted.batchModal.title')}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {t('director.shortlisted.batchModal.sub', { count: selectedIds.length })}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsBatchConfirmOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                {t('director.shortlisted.batchModal.remarksLabel')}
              </label>
              <textarea
                rows={3}
                value={batchRemarks}
                onChange={(e) => setBatchRemarks(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white text-slate-800"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsBatchConfirmOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                onClick={handleBatchApprove}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  {t('director.shortlisted.batchModal.confirm', { count: selectedIds.length })}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Single Candidate Evaluation Modal */}
      <DirectorEvaluationModal
        application={selectedApp}
        onClose={() => setSelectedApp(null)}
        onDecision={handleBoardDecision}
        onToast={showToast}
      />
    </div>
  );
};
