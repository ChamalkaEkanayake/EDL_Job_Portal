import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  LifeBuoy,
  CheckCircle2,
  Clock,
  Send,
  Search,
  Mail,
  FileText,
  Users,
  ShieldAlert,
  MessageSquare,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { translateSupportCategory, translateSupportStatus } from '../../i18n/helpers';
import {
  SUPPORT_TICKETS_UPDATED_EVENT,
  getSupportTickets,
  respondToSupportTicket,
  type SupportTicket,
  type SupportTicketStatus,
} from '../../utils/portalStorage';

<<<<<<< Updated upstream
const STATUS_BADGE: Record<SupportTicketStatus, string> = {
=======
const STATUS_BADGE_CLASS: Record<SupportTicketStatus, string> = {
>>>>>>> Stashed changes
  OPEN: 'bg-amber-50 text-amber-700 border-amber-200',
  IN_PROGRESS: 'bg-sky-50 text-sky-700 border-sky-200',
  RESOLVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export const StaffSupportInboxPage: React.FC = () => {
  const { currentUser } = useAuth();
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlTicketId = searchParams.get('ticketId');

  const staffRole: 'HR' | 'ADMIN' = currentUser?.role === 'ADMIN' ? 'ADMIN' : 'HR';

  const [allTickets, setAllTickets] = useState<SupportTicket[]>(() => getSupportTickets());
  const [scopeTab, setScopeTab] = useState<'ASSIGNED' | 'ALL'>('ASSIGNED');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'OPEN' | 'RESOLVED'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [manualSelectedId, setManualSelectedId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<
    Record<string, { reply?: string; status?: SupportTicketStatus }>
  >({});
  const [toastMsg, setToastMsg] = useState('');

  useEffect(() => {
    const sync = () => setAllTickets(getSupportTickets());
    sync();
    window.addEventListener(SUPPORT_TICKETS_UPDATED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(SUPPORT_TICKETS_UPDATED_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const scopedTickets = useMemo(() => {
    if (scopeTab === 'ALL') return allTickets;
    return allTickets.filter((t) => t.assignedRole === staffRole);
  }, [allTickets, scopeTab, staffRole]);

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedTickets.filter((t) => {
      const matchesStatus =
        statusFilter === 'ALL'
          ? true
          : statusFilter === 'RESOLVED'
            ? t.status === 'RESOLVED'
            : t.status !== 'RESOLVED';
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        t.ticketNo.toLowerCase().includes(q) ||
        t.applicantName.toLowerCase().includes(q) ||
        t.applicantEmail.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        (t.referenceNo || '').toLowerCase().includes(q)
      );
    });
  }, [scopedTickets, statusFilter, searchQuery]);

  const activeTicket = useMemo(() => {
    const targetId = manualSelectedId ?? urlTicketId;
    if (targetId) {
      const exact = allTickets.find((t) => t.id === targetId);
      if (exact) return exact;
    }
    return filteredTickets[0] || null;
  }, [manualSelectedId, urlTicketId, allTickets, filteredTickets]);

  const assignedOpenCount = useMemo(
    () =>
      allTickets.filter((t) => t.assignedRole === staffRole && t.status !== 'RESOLVED').length,
    [allTickets, staffRole]
  );

  const activeDraft = activeTicket ? drafts[activeTicket.id] : undefined;
  const replyText = activeDraft?.reply ?? activeTicket?.staffReply ?? '';
  const replyStatus: SupportTicketStatus =
    activeDraft?.status ??
    (activeTicket?.status === 'OPEN' ? 'RESOLVED' : activeTicket?.status || 'RESOLVED');

  const handleSelectTicket = (ticket: SupportTicket) => {
    setManualSelectedId(ticket.id);
    if (urlTicketId && urlTicketId !== ticket.id) {
      setSearchParams({ ticketId: ticket.id }, { replace: true });
    }
  };

  const handleUpdateDraft = (
    ticketId: string,
    patch: { reply?: string; status?: SupportTicketStatus }
  ) => {
    setDrafts((prev) => ({
      ...prev,
      [ticketId]: { ...prev[ticketId], ...patch },
    }));
  };

  const handleRespond = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket || !replyText.trim()) return;

    const next = respondToSupportTicket({
      ticketId: activeTicket.id,
      status: replyStatus,
      staffReply: replyText,
      respondedBy: currentUser?.name || `${staffRole} Desk`,
      respondedRole: staffRole,
    });
    setAllTickets(next);
    setToastMsg(
      t('support.staff.toastSent', {
        ticketNo: activeTicket.ticketNo,
        status: translateSupportStatus(t, replyStatus),
      })
    );
    window.setTimeout(() => setToastMsg(''), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <LifeBuoy className="w-6 h-6 text-sky-600" />
            {staffRole === 'HR'
              ? t('support.staff.hrTitle')
              : t('support.staff.adminTitle')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {staffRole === 'HR'
              ? t('support.staff.hrSubtitle')
              : t('support.staff.adminSubtitle')}
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-800 self-start sm:self-auto">
          <Clock className="w-4 h-4 text-amber-600" />
          <span>
            {t('support.staff.queueBadge', { count: assignedOpenCount, role: staffRole })}
          </span>
        </div>
      </div>

      {toastMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center p-1 rounded-xl bg-slate-100/80 border border-slate-200/80">
            <button
              type="button"
              onClick={() => setScopeTab('ASSIGNED')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                scopeTab === 'ASSIGNED'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {staffRole === 'HR' ? (
                <Users className="w-3.5 h-3.5 text-sky-600" />
              ) : (
                <ShieldAlert className="w-3.5 h-3.5 text-indigo-600" />
              )}
              <span>{t('support.staff.myQueueTab', { role: staffRole })}</span>
            </button>
            <button
              type="button"
              onClick={() => setScopeTab('ALL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                scopeTab === 'ALL'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t('support.staff.allTicketsTab', { count: allTickets.length })}
            </button>
          </div>

          <div className="inline-flex items-center p-1 rounded-xl bg-slate-100/80 border border-slate-200/80">
            {(['ALL', 'OPEN', 'RESOLVED'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  statusFilter === status
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {status === 'ALL'
                  ? t('support.staff.filterAll')
                  : status === 'OPEN'
                    ? t('support.staff.filterOpen')
                    : t('support.staff.filterResolved')}
              </button>
            ))}
          </div>
        </div>

        <div className="relative flex-1 lg:max-w-xs">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('support.staff.searchPlaceholder')}
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white text-slate-800"
          />
        </div>
      </div>

      {/* Master-Detail Inbox */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left List */}
        <div className="lg:col-span-5 space-y-2.5">
          {filteredTickets.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
              <MessageSquare className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-800">{t('support.staff.emptyTitle')}</p>
              <p className="text-xs text-slate-500">
                {t('support.staff.emptySub')}
              </p>
            </div>
          ) : (
            filteredTickets.map((ticket) => {
              const isSelected = activeTicket?.id === ticket.id;
<<<<<<< Updated upstream
              const badgeClassName = STATUS_BADGE[ticket.status];
=======
              const badgeClass = STATUS_BADGE_CLASS[ticket.status];
>>>>>>> Stashed changes
              return (
                <button
                  key={ticket.id}
                  type="button"
                  onClick={() => handleSelectTicket(ticket)}
                  className={`w-full text-left p-4 rounded-2xl border transition cursor-pointer space-y-2 ${
                    isSelected
                      ? 'bg-sky-50/40 border-sky-400 ring-1 ring-sky-200 shadow-xs'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        {ticket.ticketNo}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          ticket.assignedRole === 'HR'
                            ? 'bg-sky-50 text-sky-700 border-sky-200'
                            : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                        }`}
                      >
                        {ticket.assignedRole}
                      </span>
                    </div>
                    <span
<<<<<<< Updated upstream
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${badgeClassName}`}
=======
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${badgeClass}`}
>>>>>>> Stashed changes
                    >
                      {translateSupportStatus(t, ticket.status)}
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm font-bold text-slate-900 line-clamp-1">
                    {ticket.subject}
                  </p>
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="truncate">{ticket.applicantName}</span>
                    <span className="shrink-0">{ticket.createdAt.split(',')[0]}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Right Detail & Reply Panel */}
        <div className="lg:col-span-7">
          {!activeTicket ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-400">
              {t('support.staff.selectPrompt')}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-5">
              <div className="pb-4 border-b border-slate-100 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold font-mono px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700">
                      {activeTicket.ticketNo}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">
                      {translateSupportCategory(t, activeTicket.category)}
                    </span>
                  </div>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
<<<<<<< Updated upstream
                      STATUS_BADGE[activeTicket.status]
=======
                      STATUS_BADGE_CLASS[activeTicket.status]
>>>>>>> Stashed changes
                    }`}
                  >
                    {translateSupportStatus(t, activeTicket.status)}
                  </span>
                </div>

                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  {activeTicket.subject}
                </h2>

                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pt-1">
                  <span className="font-semibold text-slate-700">{activeTicket.applicantName}</span>
                  <span className="inline-flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    {activeTicket.applicantEmail}
                  </span>
                  {activeTicket.referenceNo && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-50 border border-slate-200 text-slate-700 font-medium">
                      <FileText className="w-3 h-3 text-slate-400" />
                      {t('support.staff.refLabel', { ref: activeTicket.referenceNo })}
                    </span>
                  )}
                </div>
              </div>

              {/* Candidate Message */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span className="font-bold uppercase tracking-wider text-slate-600">
                    {t('support.staff.candidateInquiry')}
                  </span>
                  <span>{activeTicket.createdAt}</span>
                </div>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {activeTicket.message}
                </p>
              </div>

              {/* Response Form */}
              <form onSubmit={handleRespond} className="space-y-3.5 pt-1">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-800">
                    {t('support.staff.officialResponseLabel', { role: staffRole })}
                  </label>
                  <div className="flex items-center gap-2 text-xs">
<<<<<<< Updated upstream
                    <span className="text-slate-500 font-medium">
                      {t('support.staff.setStatusLabel')}
                    </span>
=======
                    <span className="text-slate-500 font-medium">{t('support.staff.setStatusLabel')}</span>
>>>>>>> Stashed changes
                    <select
                      value={replyStatus}
                      onChange={(e) =>
                        handleUpdateDraft(activeTicket.id, {
                          status: e.target.value as SupportTicketStatus,
                        })
                      }
                      className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer focus:outline-none focus:ring-2 focus:ring-sky-500"
                    >
<<<<<<< Updated upstream
                      <option value="IN_PROGRESS">{translateSupportStatus(t, 'IN_PROGRESS')}</option>
                      <option value="RESOLVED">{translateSupportStatus(t, 'RESOLVED')}</option>
=======
                      <option value="IN_PROGRESS">{t('support.status.inProgress')}</option>
                      <option value="RESOLVED">{t('support.status.resolved')}</option>
>>>>>>> Stashed changes
                      <option value="OPEN">{t('support.staff.keepOpenOption')}</option>
                    </select>
                  </div>
                </div>

                <textarea
                  rows={4}
                  required
                  value={replyText}
                  onChange={(e) =>
                    handleUpdateDraft(activeTicket.id, { reply: e.target.value })
                  }
                  placeholder={t('support.staff.replyPlaceholder')}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 resize-none"
                />

                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11px] text-slate-400">
                    {activeTicket.respondedBy
                      ? t('support.staff.lastUpdatedBy', {
                          name: activeTicket.respondedBy,
                          date: activeTicket.updatedAt,
                        })
                      : t('support.staff.notifyHint')}
                  </span>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {t('support.staff.sendReplyBtn')}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
