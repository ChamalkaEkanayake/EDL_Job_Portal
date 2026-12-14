import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  LifeBuoy,
  Send,
  CheckCircle2,
  Clock,
  MessageSquare,
  Search,
  ShieldAlert,
  Users,
  Sparkles,
  FileText,
  Phone,
  Mail,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import {
  translateSupportCategory,
  translateSupportStatus,
  translateSupportTeam,
} from '../../i18n/helpers';
import {
  SUPPORT_CATEGORY_META,
  SUPPORT_TICKETS_UPDATED_EVENT,
  createSupportTicket,
  getApplicantApplications,
  getAssignedRoleForCategory,
  getHrVacancies,
  getSupportTickets,
  type SupportCategory,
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

export const CandidateSupportPage: React.FC = () => {
  const { currentUser } = useAuth();
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlTicketId = searchParams.get('ticketId');

  const [tickets, setTickets] = useState<SupportTicket[]>(() =>
    getSupportTickets({ applicantEmail: currentUser?.email })
  );

  // Sync live updates when staff responds or new ticket is submitted
  useEffect(() => {
    const sync = () => {
      setTickets(getSupportTickets({ applicantEmail: currentUser?.email }));
    };
    sync();
    window.addEventListener(SUPPORT_TICKETS_UPDATED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(SUPPORT_TICKETS_UPDATED_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [currentUser?.email]);

  const applications = useMemo(
    () => getApplicantApplications(currentUser?.email),
    [currentUser?.email]
  );
  const vacancies = useMemo(
    () => getHrVacancies().filter((v) => v.status === 'PUBLISHED'),
    []
  );

  // Form state
  const [category, setCategory] = useState<SupportCategory>('VACANCY_CLARIFICATION');
  const [referenceNo, setReferenceNo] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submittedBanner, setSubmittedBanner] = useState<SupportTicket | null>(null);

  // List filter state
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'RESOLVED'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const routedRole = getAssignedRoleForCategory(category);
<<<<<<< Updated upstream
=======
  const routedTeamLabel = translateSupportTeam(t, routedRole);
  const categoryDesc = t(`support.categories.${category}.description`);
>>>>>>> Stashed changes

  const stats = useMemo(() => {
    const openCount = tickets.filter((t) => t.status !== 'RESOLVED').length;
    const resolvedCount = tickets.filter((t) => t.status === 'RESOLVED').length;
    return { total: tickets.length, openCount, resolvedCount };
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tickets.filter((t) => {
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
        t.subject.toLowerCase().includes(q) ||
        t.message.toLowerCase().includes(q) ||
        (t.referenceNo || '').toLowerCase().includes(q)
      );
    });
  }, [tickets, statusFilter, searchQuery]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;

    const created = createSupportTicket({
      applicantName: currentUser?.name || 'Chamalka Ekanayaka',
      applicantEmail: currentUser?.email || 'applicant@edl.lk',
      category,
      referenceNo,
      subject,
      message,
    });

    setTickets(getSupportTickets({ applicantEmail: currentUser?.email }));
    setSubmittedBanner(created);
    setSubject('');
    setMessage('');
    setReferenceNo('');
    if (urlTicketId) {
      setSearchParams({}, { replace: true });
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <LifeBuoy className="w-6 h-6 text-sky-600" />
            {t('support.candidate.pageTitle')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {t('support.candidate.pageSubtitle')}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-800">
            <Clock className="w-3.5 h-3.5" />
            {t('support.candidate.openBadge', { count: stats.openCount })}
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {t('support.candidate.resolvedBadge', { count: stats.resolvedCount })}
          </span>
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Submit New Support Inquiry */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-sm font-bold text-slate-900">{t('support.candidate.formTitle')}</h2>
                <p className="text-[11px] text-slate-500">
                  {t('support.candidate.formSubtitle')}
                </p>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-100">
                {t('support.candidate.autoRoutedBadge')}
              </span>
            </div>

            {submittedBanner && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
                <div className="flex items-center justify-between gap-2 font-bold">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    {t('support.candidate.submittedTitle', { ticketNo: submittedBanner.ticketNo })}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSubmittedBanner(null)}
                    className="text-[11px] font-semibold text-emerald-700 hover:underline cursor-pointer"
                  >
                    {t('support.candidate.dismiss')}
                  </button>
                </div>
                <p className="text-[11px] text-emerald-800">
                  {t('support.candidate.assignedMsg', {
                    team: translateSupportTeam(t, submittedBanner.assignedRole),
                  })}
                </p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {/* Category Selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t('support.candidate.categoryLabel')}
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as SupportCategory)}
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white text-slate-800 cursor-pointer"
                >
                  {(Object.keys(SUPPORT_CATEGORY_META) as SupportCategory[]).map((key) => (
                    <option key={key} value={key}>
                      {translateSupportCategory(t, key)}
                    </option>
                  ))}
                </select>

                {/* Live Option 1 Auto-Routing Indicator */}
                <div
                  className={`mt-2 p-2.5 rounded-xl border text-[11px] flex items-start gap-2 ${
                    routedRole === 'HR'
                      ? 'bg-sky-50/70 border-sky-200 text-sky-900'
                      : 'bg-indigo-50/70 border-indigo-200 text-indigo-900'
                  }`}
                >
                  {routedRole === 'HR' ? (
                    <Users className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                  ) : (
                    <ShieldAlert className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p className="font-bold">
<<<<<<< Updated upstream
                      {t('support.candidate.routesTo', {
                        team: translateSupportTeam(t, routedRole),
                        role: routedRole,
                      })}
                    </p>
                    <p className="text-[10px] opacity-85 mt-0.5">
                      {t(`support.categories.${category}.description`)}
                    </p>
=======
                      {t('support.candidate.routesTo', { team: routedTeamLabel, role: routedRole })}
                    </p>
                    <p className="text-[10px] opacity-85 mt-0.5">{categoryDesc}</p>
>>>>>>> Stashed changes
                  </div>
                </div>
              </div>

              {/* Optional Related Reference / Vacancy */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t('support.candidate.relatedRecordLabel')}
                </label>
                <select
                  value={referenceNo}
                  onChange={(e) => setReferenceNo(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white text-slate-700 cursor-pointer"
                >
                  <option value="">{t('support.candidate.generalOption')}</option>
                  {applications.map((app) => (
                    <option key={app.id} value={app.referenceNo}>
<<<<<<< Updated upstream
                      {t('support.candidate.appOption', {
                        ref: app.referenceNo,
                        title: app.jobTitle,
                      })}
=======
                      {t('support.candidate.appOption', { ref: app.referenceNo, title: app.jobTitle })}
>>>>>>> Stashed changes
                    </option>
                  ))}
                  {vacancies.map((vac) => (
                    <option key={vac.id} value={vac.jobCode}>
<<<<<<< Updated upstream
                      {t('support.candidate.vacOption', {
                        code: vac.jobCode,
                        title: vac.title,
                      })}
=======
                      {t('support.candidate.vacOption', { code: vac.jobCode, title: vac.title })}
>>>>>>> Stashed changes
                    </option>
                  ))}
                </select>
              </div>

              {/* Subject */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t('support.candidate.subjectLabel')}
                </label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder={t('support.candidate.subjectPlaceholder')}
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white text-slate-800"
                />
              </div>

              {/* Detailed Message */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t('support.candidate.messageLabel')}
                </label>
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={t('support.candidate.messagePlaceholder')}
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white text-slate-800 resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-xs transition cursor-pointer"
              >
                <Send className="w-4 h-4" />
<<<<<<< Updated upstream
                {t('support.candidate.submitBtn', { team: translateSupportTeam(t, routedRole) })}
=======
                {t('support.candidate.submitBtn', { team: routedTeamLabel })}
>>>>>>> Stashed changes
              </button>
            </form>
          </div>

          {/* Direct Helpline Box */}
          <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 text-xs space-y-2">
            <p className="font-bold text-slate-800 text-[11px] uppercase tracking-wider">
              {t('support.candidate.officialDesk')}
            </p>
            <div className="flex flex-wrap gap-3 text-[11px] text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-sky-600" />
                {t('support.candidate.hotlineLabel')} <strong className="text-slate-800">1987</strong> / 011 242 2255
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-sky-600" />
                <strong className="text-slate-800">recruitment@edl.lk</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Right: My Support Inquiries & Official Replies */}
        <div className="lg:col-span-7 space-y-4">
          {/* Filter & Search Bar */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="inline-flex items-center p-1 rounded-xl bg-slate-100/80 border border-slate-200/80 self-start">
              {(
                [
                  { id: 'ALL', label: t('support.candidate.tabAll', { count: stats.total }) },
                  { id: 'ACTIVE', label: t('support.candidate.tabOpen', { count: stats.openCount }) },
                  { id: 'RESOLVED', label: t('support.candidate.tabResolved', { count: stats.resolvedCount }) },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    statusFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative flex-1 sm:max-w-xs">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('support.candidate.searchPlaceholder')}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white text-slate-800"
              />
            </div>
          </div>

          {/* Ticket Cards */}
          {filteredTickets.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
              <MessageSquare className="w-9 h-9 text-slate-300 mx-auto" />
              <h3 className="text-sm font-bold text-slate-800">{t('support.candidate.emptyTitle')}</h3>
              <p className="text-xs text-slate-500">
                {t('support.candidate.emptySub')}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredTickets.map((ticket) => {
<<<<<<< Updated upstream
                const badgeClassName = STATUS_BADGE[ticket.status];
=======
                const badgeClass = STATUS_BADGE_CLASS[ticket.status];
>>>>>>> Stashed changes
                const isHighlighted = urlTicketId === ticket.id;

                return (
                  <div
                    key={ticket.id}
                    className={`bg-white rounded-2xl border p-5 shadow-2xs space-y-3 transition ${
                      isHighlighted
                        ? 'border-sky-400 ring-2 ring-sky-200/80'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-bold font-mono px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200/80">
                          {ticket.ticketNo}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                            ticket.assignedRole === 'HR'
                              ? 'bg-sky-50 text-sky-700 border-sky-200'
                              : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                          }`}
                        >
                          {t('support.candidate.assignedBadge', { role: ticket.assignedRole })}
                        </span>
                        {ticket.referenceNo && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-50 text-slate-600 border border-slate-200">
                            <FileText className="w-3 h-3 text-slate-400" />
                            {ticket.referenceNo}
                          </span>
                        )}
                      </div>

                      <span
<<<<<<< Updated upstream
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${badgeClassName}`}
=======
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${badgeClass}`}
>>>>>>> Stashed changes
                      >
                        {translateSupportStatus(t, ticket.status)}
                      </span>
                    </div>

                    <div>
                      <p className="text-[11px] font-semibold text-slate-400">
                        {translateSupportCategory(t, ticket.category)}
                      </p>
                      <h3 className="text-sm font-bold text-slate-900 mt-0.5">{ticket.subject}</h3>
                      <p className="text-xs text-slate-600 mt-1.5 leading-relaxed whitespace-pre-line">
                        {ticket.message}
                      </p>
                    </div>

                    {ticket.staffReply ? (
                      <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200/90 space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-bold text-emerald-900 inline-flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                            {t('support.candidate.officialResponse', {
                              responder: ticket.respondedBy || ticket.assignedRole,
                            })}
                          </span>
                          <span className="text-[10px] text-emerald-700">{ticket.updatedAt}</span>
                        </div>
                        <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                          {ticket.staffReply}
                        </p>
                      </div>
                    ) : (
                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                        <span>
                          {t('support.candidate.awaitingResponse')}{' '}
                          <strong className="text-slate-600">
                            {translateSupportTeam(t, ticket.assignedRole)}
                          </strong>
                        </span>
                        <span>{t('support.candidate.submittedOn', { date: ticket.createdAt })}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
