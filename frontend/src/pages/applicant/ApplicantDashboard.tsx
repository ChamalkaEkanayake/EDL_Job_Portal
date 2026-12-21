import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Clock,
  CheckCircle2,
  Calendar,
  Building2,
  FileCheck2,
  ShieldCheck,
  Download,
  X,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Info,
  Award,
  Megaphone,
  HelpCircle,
  ArrowUpRight,
  Mail,
  Phone,
  AlertTriangle,
  Printer,
  UploadCloud,
  MapPin,
  Briefcase,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { translateApplicationStatus } from '../../i18n/helpers';
import { type ApplicantApplication } from '../../data/mockRecruitmentData';
import {
  getPortalSettings,
  getApplicantApplications,
  openApplicationDocumentFromBackend,
} from '../../utils/portalStorage';
import { printOfficialCallLetter } from '../../utils/printCallLetter';

export const ApplicantDashboard: React.FC = () => {
  const { currentUser } = useAuth();
  const { t } = useLanguage();
  const [applications] = useState<ApplicantApplication[]>(() =>
    getApplicantApplications(currentUser?.email)
  );
  const [selectedApplication, setSelectedApplication] = useState<ApplicantApplication | undefined>(
    applications[0]
  );
  const [showGuidelineModal, setShowGuidelineModal] = useState(false);
  const portalSettings = getPortalSettings();
  const [showAnnouncementBanner, setShowAnnouncementBanner] = useState(
    Boolean(portalSettings.announcementBanner.trim())
  );
  const [activeFaqIndex, setActiveFaqIndex] = useState<number | null>(0);

  // Official EDL Recruitment Bulletins & Gazette Notices
  const edlNotices = [
    {
      id: 'not-1',
      tag: t('applicantDash.notices.n1Tag'),
      tagColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      title: t('applicantDash.notices.n1Title'),
      date: '2026-11-25',
      division: t('applicantDash.notices.n1Div'),
      description: t('applicantDash.notices.n1Desc'),
      important: true,
      pdfRef: 'Gazette-2381-EDL.pdf',
    },
    {
      id: 'not-2',
      tag: t('applicantDash.notices.n2Tag'),
      tagColor: 'bg-sky-50 text-sky-700 border-sky-200',
      title: t('applicantDash.notices.n2Title'),
      date: '2026-11-22',
      division: t('applicantDash.notices.n2Div'),
      description: t('applicantDash.notices.n2Desc'),
      important: false,
      pdfRef: 'Exam-Centre-Guidelines.pdf',
    },
    {
      id: 'not-3',
      tag: t('applicantDash.notices.n3Tag'),
      tagColor: 'bg-amber-50 text-amber-800 border-amber-200',
      title: t('applicantDash.notices.n3Title'),
      date: '2026-11-18',
      division: t('applicantDash.notices.n3Div'),
      description: t('applicantDash.notices.n3Desc'),
      important: false,
      pdfRef: 'Anti-Fraud-Advisory.pdf',
    },
  ];

  // Frequently Asked Questions for Candidates
  const faqItems = [
    {
      q: t('applicantDash.faqs.q1'),
      a: t('applicantDash.faqs.a1'),
      category: t('applicantDash.faqs.c1'),
    },
    {
      q: t('applicantDash.faqs.q2'),
      a: t('applicantDash.faqs.a2'),
      category: t('applicantDash.faqs.c2'),
    },
    {
      q: t('applicantDash.faqs.q3'),
      a: t('applicantDash.faqs.a3'),
      category: t('applicantDash.faqs.c3'),
    },
    {
      q: t('applicantDash.faqs.q4'),
      a: t('applicantDash.faqs.a4'),
      category: t('applicantDash.faqs.c4'),
    },
    {
      q: t('applicantDash.faqs.q5'),
      a: t('applicantDash.faqs.a5'),
      category: t('applicantDash.faqs.c5'),
    },
  ];

  // Live Priority Candidate Metrics for Action Center & Square Tiles
  const actionRequiredApps = applications.filter(
    (app) => app.status === 'Requires Further Information'
  );
  const actionRequiredApp = actionRequiredApps[0];
  const callLetterApp = applications.find((app) => Boolean(app.callLetter));
  const approvedApps = applications.filter((app) => app.status === 'Approved');
  const approvedApp = approvedApps[0];

  const getExamCountdownLabel = (dateStr?: string) => {
    if (!dateStr) return t('applicantDash.countdownScheduled');
    const target = new Date(`${dateStr}T00:00:00`);
    const now = new Date();
    const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diffDays = Math.ceil((target.getTime() - todayMidnight.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays > 1) return t('applicantDash.countdownInDays', { count: diffDays });
    if (diffDays === 1) return t('applicantDash.countdownTomorrow');
    if (diffDays === 0) return t('applicantDash.countdownToday');
    return dateStr;
  };

  // Status step labels conforming to the official EDL recruitment workflow
  const workflowSteps = [
    { label: t('applicantDash.steps.submittedLabel'), desc: t('applicantDash.steps.submittedDesc') },
    { label: t('applicantDash.steps.hrLabel'), desc: t('applicantDash.steps.hrDesc') },
    { label: t('applicantDash.steps.shortlistedLabel'), desc: t('applicantDash.steps.shortlistedDesc') },
    { label: t('applicantDash.steps.boardLabel'), desc: t('applicantDash.steps.boardDesc') },
    { label: t('applicantDash.steps.approvedLabel'), desc: t('applicantDash.steps.approvedDesc') },
  ];

  return (
    <>
      <div className="space-y-6 max-w-7xl mx-auto pb-12">
        {/* 1. Header & Welcome Area */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              {t('applicantDash.welcomeBack')},{' '}
              {currentUser?.name?.trim().split(/\s+/)[0] || t('applicantDash.defaultApplicant')}!
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              {t('applicantDash.subtitle')}
            </p>
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-slate-200/90 shadow-2xs text-xs font-semibold text-slate-700 self-start sm:self-auto">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>{t('applicantDash.candidateId')}: <strong className="text-sky-700">{currentUser?.id ? `#${currentUser.id.slice(-6)}` : '#APP-7021'}</strong></span>
          </div>
        </div>

        {/* Live Admin Portal Announcement Notice */}
        {showAnnouncementBanner && portalSettings.announcementBanner.trim() && (
          <div className="rounded-2xl bg-sky-50 border border-sky-200 px-4 py-3 flex items-start sm:items-center justify-between gap-3 text-xs text-sky-950 shadow-2xs">
            <div className="flex items-start sm:items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                <Megaphone className="w-4 h-4" />
              </div>
              <p className="leading-relaxed">
                <strong className="font-bold text-sky-900">{t('applicantDash.portalNotice')} ({portalSettings.recruitmentCycle}): </strong>
                {portalSettings.announcementBanner}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAnnouncementBanner(false)}
              className="p-1 rounded-lg text-sky-600 hover:bg-sky-100 cursor-pointer shrink-0"
              title={t('applicantDash.dismissNotice')}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 2. Candidate Priority Action Center & Square Tiles (Modern Light Bar + Square Style) */}
        <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
          {/* Top Crisp Header Strip */}
          <div className="px-4 sm:px-5 py-3 bg-gradient-to-r from-sky-50/80 via-white to-amber-50/50 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-sky-600 text-white flex items-center justify-center shadow-2xs shrink-0">
                <Award className="w-4 h-4" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xs sm:text-sm font-bold text-slate-900">
                    {t('applicantDash.actionCenterTitle')}
                  </h2>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-sky-100 text-sky-800 border border-sky-200/80">
                    {portalSettings.recruitmentCycle}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  {t('applicantDash.actionCenterSub')}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowGuidelineModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-sky-300 hover:bg-sky-50/50 text-slate-700 text-[11px] font-semibold transition cursor-pointer"
              >
                <Info className="w-3.5 h-3.5 text-sky-600" />
                <span>{t('applicantDash.fullGazetteBtn')}</span>
              </button>
              <Link
                to="/applicant/vacancies"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-semibold shadow-2xs transition"
              >
                <Briefcase className="w-3.5 h-3.5" />
                <span>{t('nav.exploreVacancies')}</span>
              </Link>
            </div>
          </div>

          {/* Main Split Grid: Left Action Bars + Right 2x2 Square Tiles */}
          <div className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* Left: Live Priority Action Bars */}
            <div className="lg:col-span-6 flex flex-col justify-between gap-3">
              {actionRequiredApp && (
                <div className="interactive-tile-subtle tile-amber rounded-lg border border-amber-200 border-l-4 border-l-amber-500 bg-amber-50/60 p-3.5 flex flex-col justify-between gap-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 mt-0.5">
                        <AlertTriangle className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-200/80 text-amber-950">
                            {t('applicantDash.actionRequiredBadge')}
                          </span>
                          <span className="text-[11px] font-mono font-bold text-amber-900">
                            {actionRequiredApp.referenceNo}
                          </span>
                        </div>
                        <h3 className="text-xs sm:text-sm font-bold text-slate-900 mt-1 truncate">
                          {actionRequiredApp.requestedDocLabel || t('applicantDash.supportingDocNeeded')}
                        </h3>
                        <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5 leading-relaxed">
                          {actionRequiredApp.statusRemark}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <Link
                      to="/applicant/applications"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold shadow-2xs transition"
                    >
                      <UploadCloud className="w-3.5 h-3.5" />
                      <span>{t('applicantDash.uploadDocNow')}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              )}

              {callLetterApp?.callLetter ? (
                <div className="interactive-tile-subtle rounded-lg border border-sky-200 border-l-4 border-l-sky-600 bg-sky-50/60 p-3.5 flex flex-col justify-between gap-2.5">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center shrink-0 mt-0.5">
                      <Calendar className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-sky-600 text-white">
                            {getExamCountdownLabel(callLetterApp.callLetter.date)}
                          </span>
                          <span className="text-[11px] font-mono font-bold text-sky-800">
                            {callLetterApp.referenceNo}
                          </span>
                        </div>
                        <span className="text-[11px] font-semibold text-slate-600">
                          {callLetterApp.callLetter.date} • {callLetterApp.callLetter.time}
                        </span>
                      </div>
                      <h3 className="text-xs sm:text-sm font-bold text-slate-900 mt-1 truncate">
                        {callLetterApp.callLetter.type}
                      </h3>
                      <p className="text-[11px] text-slate-600 flex items-center gap-1 mt-0.5 truncate">
                        <MapPin className="w-3 h-3 text-sky-600 shrink-0" />
                        <span className="truncate">{callLetterApp.callLetter.venue}</span>
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <Link
                      to="/applicant/calendar"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-sky-200 hover:bg-sky-50 text-sky-800 text-[11px] font-semibold transition"
                    >
                      <Calendar className="w-3 h-3" />
                      <span>{t('applicantDash.viewCalendar')}</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() =>
                        printOfficialCallLetter({
                          candidateName: currentUser?.name || 'Chamalka Ekanayaka',
                          candidateNic: '199724501892',
                          referenceNo: callLetterApp.referenceNo,
                          jobTitle: callLetterApp.jobTitle,
                          department: callLetterApp.department,
                          callLetter: callLetterApp.callLetter!,
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-bold shadow-2xs transition cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>{t('applicantDash.downloadCallLetter')}</span>
                    </button>
                  </div>
                </div>
              ) : approvedApp ? (
                <div className="interactive-tile-subtle tile-emerald rounded-lg border border-emerald-200 border-l-4 border-l-emerald-500 bg-emerald-50/60 p-3.5 flex flex-col justify-between gap-2.5">
                  <div className="flex items-start gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-600 text-white">
                        {t('applicantDash.boardApprovedBadge', { ref: approvedApp.referenceNo })}
                      </span>
                      <h3 className="text-xs sm:text-sm font-bold text-slate-900 mt-1">
                        {approvedApp.jobTitle}
                      </h3>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        {approvedApp.statusRemark}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                !actionRequiredApp && (
                  <div className="interactive-tile-subtle rounded-lg border border-slate-200 border-l-4 border-l-sky-600 bg-slate-50/70 p-4 flex items-center justify-between gap-3 h-full">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        {t('applicantDash.allTasksUpToDate')}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {t('applicantDash.noUrgentUploads')}
                      </p>
                    </div>
                    <Link
                      to="/applicant/vacancies"
                      className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shrink-0"
                    >
                      {t('common.applyNow')}
                    </Link>
                  </div>
                )
              )}
            </div>

            {/* Right: 2x2 Crisp Square Action Tiles */}
            <div className="lg:col-span-6 grid grid-cols-2 gap-3">
              {/* Square Tile 1: Exam & Call Letter */}
              <div className="group interactive-tile rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-white p-3.5 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <div className="w-8 h-8 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                    <Printer className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200/80">
                    {callLetterApp?.callLetter ? callLetterApp.callLetter.date : t('applicantDash.noneLabel')}
                  </span>
                </div>
                <div className="mt-2.5">
                  <p className="text-xs font-bold text-slate-900">{t('applicantDash.callLetterTile')}</p>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">
                    {callLetterApp ? callLetterApp.referenceNo : t('applicantDash.noScheduledExam')}
                  </p>
                </div>
                <div className="mt-2.5 pt-2 border-t border-slate-200/70">
                  {callLetterApp?.callLetter ? (
                    <button
                      type="button"
                      onClick={() =>
                        printOfficialCallLetter({
                          candidateName: currentUser?.name || 'Chamalka Ekanayaka',
                          candidateNic: '199724501892',
                          referenceNo: callLetterApp.referenceNo,
                          jobTitle: callLetterApp.jobTitle,
                          department: callLetterApp.department,
                          callLetter: callLetterApp.callLetter!,
                        })
                      }
                      className="text-[11px] font-bold text-sky-700 hover:text-sky-900 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>{t('common.printPdf')}</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  ) : (
                    <Link
                      to="/applicant/calendar"
                      className="text-[11px] font-bold text-sky-700 hover:text-sky-900 inline-flex items-center gap-1"
                    >
                      <span>{t('applicantDash.viewCalendar')}</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </Link>
                  )}
                </div>
              </div>

              {/* Square Tile 2: Pending Document Uploads */}
              <div className="group interactive-tile tile-amber rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-white p-3.5 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                    <UploadCloud className="w-4 h-4" />
                  </div>
                  <span
                    className={`text-sm font-black px-2 py-0.5 rounded ${
                      actionRequiredApps.length > 0
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {actionRequiredApps.length}
                  </span>
                </div>
                <div className="mt-2.5">
                  <p className="text-xs font-bold text-slate-900">{t('applicantDash.pendingUploadsTile')}</p>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">
                    {actionRequiredApps.length > 0
                      ? t('applicantDash.needsPdfSuffix', { ref: actionRequiredApps[0].referenceNo })
                      : t('applicantDash.allDocsClear')}
                  </p>
                </div>
                <div className="mt-2.5 pt-2 border-t border-slate-200/70">
                  <Link
                    to="/applicant/applications"
                    className="text-[11px] font-bold text-amber-700 hover:text-amber-900 inline-flex items-center gap-1"
                  >
                    <span>{t('applicantDash.manageUploads')}</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>

              {/* Square Tile 3: Board Approved Offers */}
              <div className="group interactive-tile tile-emerald rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-white p-3.5 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <span className="text-sm font-black px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                    {approvedApps.length}
                  </span>
                </div>
                <div className="mt-2.5">
                  <p className="text-xs font-bold text-slate-900">{t('applicantDash.boardApprovedTile')}</p>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">
                    {approvedApp ? approvedApp.referenceNo : t('applicantDash.awaitingBoardReview')}
                  </p>
                </div>
                <div className="mt-2.5 pt-2 border-t border-slate-200/70">
                  <Link
                    to="/applicant/applications"
                    className="text-[11px] font-bold text-emerald-700 hover:text-emerald-900 inline-flex items-center gap-1"
                  >
                    <span>{t('applicantDash.viewOfferStatus')}</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>

              {/* Square Tile 4: Profile & Helpdesk */}
              <div className="group interactive-tile tile-indigo rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-white p-3.5 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200/80">
                    {t('applicantDash.readyBadge')}
                  </span>
                </div>
                <div className="mt-2.5">
                  <p className="text-xs font-bold text-slate-900">{t('applicantDash.vaultSupportTile')}</p>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">
                    {t('applicantDash.vaultSub')}
                  </p>
                </div>
                <div className="mt-2.5 pt-2 border-t border-slate-200/70">
                  <Link
                    to="/applicant/profile"
                    className="text-[11px] font-bold text-indigo-700 hover:text-indigo-900 inline-flex items-center gap-1"
                  >
                    <span>{t('applicantDash.updateVault')}</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Clean Metric Overview Cards (Spacious, balanced, beautiful) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

          {/* Stat 1: Applications */}
          <div className="group interactive-tile bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">{t('applicantDash.totalApplications')}</span>
              <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
                <FileText className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-slate-900 leading-tight">
              {applications.length}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {t('applicantDash.activeInCycle', { year: portalSettings.recruitmentCycle })}
            </p>
          </div>

          {/* Stat 2: Active Stage */}
          <div className="group interactive-tile tile-amber bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                {t('applicantDash.currentStageTitle')}
              </span>
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <div className="text-xl font-bold text-amber-600 leading-tight truncate">
              {selectedApplication
                ? translateApplicationStatus(t, selectedApplication.status)
                : t('applicantDash.noActiveSubmissions')}
            </div>
            <p className="text-xs text-slate-500 mt-1 truncate">
              {selectedApplication?.jobTitle?.split('(')[0] || t('applicantDash.checkVacanciesBelow')}
            </p>
          </div>

          {/* Stat 3: Profile Readiness */}
          <div className="group interactive-tile tile-emerald bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                {t('applicantDash.profileCompletenessTitle')}
              </span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
                <FileCheck2 className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <div className="text-2xl font-black text-slate-900 leading-tight">85%</div>
              <span className="text-xs font-semibold text-emerald-600">
                {t('applicantDash.verifiedLabel')}
              </span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-2 mt-2 overflow-hidden">
              <div className="bg-emerald-500 h-2 rounded-full w-[85%]" />
            </div>
          </div>

        </div>

        {/* 4. Beautiful Progress Tracker Section (De-cluttered and clean) */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 space-y-6">

          {/* Tracker Header with Application Switcher Tabs */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-sky-600" />
                <h2 className="text-base font-bold text-slate-900 tracking-tight">
                  {t('applicantDash.pipelineTitle')}
                </h2>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {t('applicantDash.pipelineSubtitle')}
              </p>
            </div>

            {/* Application selector tabs */}
            <div className="flex flex-wrap gap-2">
              {applications.map((app) => (
                <button
                  key={app.id}
                  onClick={() => setSelectedApplication(app)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${selectedApplication?.id === app.id
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                >
                  <span>{app.referenceNo}</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded font-semibold ${selectedApplication?.id === app.id ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'
                    }`}>
                    {translateApplicationStatus(t, app.status)}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Active Application Detail Banner */}
          {selectedApplication ? (
            <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200/80">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-mono font-bold text-sky-700 bg-sky-100 px-2.5 py-0.5 rounded-md">
                    {t('applicantDash.refLabel', { ref: selectedApplication.referenceNo })}
                  </span>
                  <h3 className="text-lg font-bold text-slate-900 mt-1.5">
                    {selectedApplication.jobTitle}
                  </h3>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1">
                    <span className="flex items-center gap-1">
                      <Building2 className="w-3.5 h-3.5 text-slate-400" />
                      {selectedApplication.department}
                    </span>
                    <span>•</span>
                    <span>
                      {t('applicantDash.appliedOn')}{' '}
                      <strong className="text-slate-700">{selectedApplication.appliedDate}</strong>
                    </span>
                  </div>
                </div>

                <div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold shadow-2xs">
                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                    {translateApplicationStatus(t, selectedApplication.status)}
                  </span>
                </div>
              </div>
            </div>
          ) : null}

          {/* Clean Visual Progress Stepper */}
          <div className="py-4 px-2">
            <div className="relative">
              {/* Base Line */}
              <div className="absolute top-4 left-6 right-6 h-1 bg-slate-100 -z-0" />
              {/* Progress Line */}
              <div
                className="absolute top-4 left-6 h-1 bg-sky-600 -z-0 transition-all duration-500"
                style={{
                  width: `${(((selectedApplication?.currentStepIndex ?? 0) / (workflowSteps.length - 1))) * 92}%`,
                }}
              />

              {/* Step Circles & Labels */}
              <div className="flex justify-between relative z-10">
                {workflowSteps.map((step, idx) => {
                  const isPassed = idx < (selectedApplication?.currentStepIndex ?? 0);
                  const isCurrent = idx === (selectedApplication?.currentStepIndex ?? 0);
                  return (
                    <div key={step.label} className="flex flex-col items-center text-center max-w-[90px] sm:max-w-[120px]">
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold transition-all shadow-xs ${isCurrent
                          ? 'bg-sky-600 text-white ring-4 ring-sky-100 ring-offset-1'
                          : isPassed
                            ? 'bg-emerald-600 text-white'
                            : 'bg-white text-slate-400 border-2 border-slate-200'
                          }`}
                      >
                        {isPassed ? <CheckCircle2 className="w-5 h-5" /> : idx + 1}
                      </div>

                      <span
                        className={`text-xs font-bold mt-2.5 ${isCurrent
                          ? 'text-sky-700'
                          : isPassed
                            ? 'text-slate-800'
                            : 'text-slate-400'
                          }`}
                      >
                        {step.label}
                      </span>

                      <span className="text-[11px] text-slate-400 hidden sm:block mt-0.5">
                        {step.desc}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Committee Remarks Alert Card */}
          {selectedApplication?.statusRemark && (
            <div className="p-4 rounded-xl bg-sky-50/70 border border-sky-200/70 text-xs text-sky-950 flex items-start gap-3">
              <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
              <div>
                <strong className="font-bold text-sky-900">{t('applicantDash.latestRemarks')} </strong>
                <span className="text-sky-800 leading-relaxed">{selectedApplication.statusRemark}</span>
              </div>
            </div>
          )}

          {/* Attached Supporting Documents */}
          {selectedApplication?.documentsSubmitted && selectedApplication.documentsSubmitted.length > 0 && (
            <div className="pt-2">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2.5">
                {t('applicantDash.verifiedDocsTitle')}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {selectedApplication.documentsSubmitted.map((doc) => (
                  <div
                    key={doc}
                    className="interactive-tile-subtle flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white"
                  >
                    <div className="flex items-center gap-2 truncate">
                      <FileText className="w-4 h-4 text-sky-600 shrink-0" />
                      <span className="text-xs font-medium text-slate-800 truncate">{doc}</span>
                    </div>
                    <button
                      onClick={() => {
                        void openApplicationDocumentFromBackend(selectedApplication.id, {
                          fileName: doc,
                          download: false,
                        }).catch(() => {
                          alert(t('applicantDash.downloadingDocAlert', { doc }));
                        });
                      }}
                      title={t('applicantDash.downloadPdfTitle')}
                      className="p-1 text-slate-400 hover:text-sky-600 hover:bg-sky-50 rounded-md transition cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* 5. Official EDL Bulletins & Candidate Helpdesk (FAQs) */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
                <span>{t('applicantDash.bulletinsHeading')}</span>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  {t('applicantDash.directorateBadge')}
                </span>
              </h2>
              <p className="text-xs text-slate-500">
                {t('applicantDash.bulletinsSub')}
              </p>
            </div>

            <Link
              to="/applicant/vacancies"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-sky-50 hover:text-sky-700 text-slate-700 font-semibold text-xs transition self-start sm:self-auto cursor-pointer"
            >
              <span>{t('nav.exploreVacancies')}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left Column: Official EDL Recruitment & Exam Notices */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-sky-50 text-sky-700">
                      <Megaphone className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 text-sm">
                        {t('applicantDash.noticesTitle')}
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        {t('applicantDash.noticesSubtitle')}
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                    {t('applicantDash.liveFeedBadge')}
                  </span>
                </div>

                <div className="space-y-3">
                  {edlNotices.map((notice) => (
                    <div
                      key={notice.id}
                      className="interactive-tile-subtle p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 hover:bg-white space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${notice.tagColor}`}
                        >
                          {notice.tag}
                        </span>
                        <div className="flex items-center gap-1 text-[11px] text-slate-400">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          <span>{notice.date}</span>
                        </div>
                      </div>

                      <h4 className="text-xs font-bold text-slate-900 leading-snug">
                        {notice.title}
                      </h4>

                      <p className="text-[11px] text-slate-600 leading-relaxed">
                        {notice.description}
                      </p>

                      <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px]">
                        <span className="text-slate-500 flex items-center gap-1">
                          <Building2 className="w-3 h-3 text-slate-400" />
                          <span>{notice.division}</span>
                        </span>
                        <button
                          onClick={() =>
                            alert(t('applicantDash.downloadingCircular', { ref: notice.pdfRef }))
                          }
                          className="font-semibold text-sky-600 hover:text-sky-700 hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <Download className="w-3 h-3" />
                          <span>{t('applicantDash.circularPdf')}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-3 bg-amber-50/70 rounded-xl border border-amber-200/70 text-[11px] text-amber-900 flex items-start gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  <strong>{t('applicantDash.officialNoticeBold')}</strong>{' '}
                  {t('applicantDash.officialNoticeFooter')}
                </span>
              </div>
            </div>

            {/* Right Column: Candidate Helpdesk & Frequently Asked Questions (FAQ) */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-purple-50 text-purple-700">
                      <HelpCircle className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 text-sm">
                        {t('applicantDash.faqTitle')}
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        {t('applicantDash.faqSubtitle')}
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-800">
                    {t('applicantDash.guidesBadge')}
                  </span>
                </div>

                {/* FAQ Accordion List */}
                <div className="space-y-2.5">
                  {faqItems.map((item, idx) => {
                    const isOpen = activeFaqIndex === idx;
                    return (
                      <div
                        key={item.q}
                        className={`interactive-tile-subtle rounded-xl border overflow-hidden ${isOpen
                          ? 'border-sky-300 bg-sky-50/20 shadow-2xs'
                          : 'border-slate-200/90 bg-white'
                          }`}
                      >
                        <button
                          type="button"
                          onClick={() => setActiveFaqIndex(isOpen ? null : idx)}
                          className="w-full p-3.5 text-left flex items-center justify-between gap-3 cursor-pointer"
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">
                              Q{idx + 1}
                            </span>
                            <span className="text-xs font-bold text-slate-900 leading-snug">
                              {item.q}
                            </span>
                          </div>
                          <div className="p-1 rounded-md text-slate-400 hover:text-slate-600 shrink-0">
                            {isOpen ? (
                              <ChevronUp className="w-4 h-4 text-sky-600" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </div>
                        </button>

                        {isOpen && (
                          <div className="px-3.5 pb-3.5 pt-1 text-xs text-slate-600 leading-relaxed border-t border-sky-100/70 bg-white/60 animate-in fade-in duration-150">
                            <p>{item.a}</p>
                            <span className="inline-block mt-2 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                              {t('applicantDash.categoryLabel', { cat: item.category })}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Recruitment Support Contacts Footer */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 text-[11px] uppercase tracking-wider">
                    {t('applicantDash.helplineHeading')}
                  </span>
                  <Link
                    to="/applicant/support"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-600 hover:text-sky-800 hover:underline"
                  >
                    <span>{t('applicantDash.submitInquiryLink')}</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div className="flex items-center gap-1.5 text-slate-700">
                    <Phone className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                    <span>
                      {t('applicantDash.hotlinePrefix')} <strong>1987</strong> / 011 242 2255
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-700">
                    <Mail className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                    <span>
                      {t('applicantDash.emailPrefix')} <strong>recruitment@edl.lk</strong>
                    </span>
                  </div>
                </div>
                <p className="text-[10px] text-slate-500 pt-1 border-t border-slate-200/60">
                  {t('applicantDash.operatingHours')}
                </p>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Full Guidelines Modal */}
      {showGuidelineModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full p-6 sm:p-8 animate-in fade-in duration-200 max-h-[90vh] overflow-y-auto">

            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center font-bold">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    {t('applicantDash.guidelinesModal.title')}
                  </h3>
                  <p className="text-xs text-slate-500">{t('applicantDash.guidelinesModal.subtitle')}</p>
                </div>
              </div>
              <button
                onClick={() => setShowGuidelineModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="py-5 space-y-4 text-xs sm:text-sm text-slate-600 leading-relaxed">
              <div className="bg-sky-50/70 p-4 rounded-2xl border border-sky-100">
                <h4 className="font-bold text-sky-900 text-sm mb-1">
                  {t('applicantDash.guidelinesModal.eligibilityTitle')}
                </h4>
                <p className="text-slate-700 text-xs">
                  {t('applicantDash.guidelinesModal.eligibilityDesc')}
                </p>
              </div>

              <div className="space-y-3">
                <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                  {t('applicantDash.guidelinesModal.keyInstructionsTitle')}
                </h4>
                <ul className="space-y-2 list-disc pl-5 text-xs text-slate-700">
                  <li>
                    <strong>{t('applicantDash.guidelinesModal.inst1Label')}</strong>{' '}
                    {t('applicantDash.guidelinesModal.inst1Text')}
                  </li>
                  <li>
                    <strong>{t('applicantDash.guidelinesModal.inst2Label')}</strong>{' '}
                    {t('applicantDash.guidelinesModal.inst2Text')}
                  </li>
                  <li>
                    <strong>{t('applicantDash.guidelinesModal.inst3Label')}</strong>{' '}
                    {t('applicantDash.guidelinesModal.inst3Text')}
                  </li>
                  <li>
                    <strong>{t('applicantDash.guidelinesModal.inst4Label')}</strong>{' '}
                    {t('applicantDash.guidelinesModal.inst4Text')}
                  </li>
                </ul>
              </div>

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                <h4 className="font-bold text-slate-900 text-xs mb-1">
                  {t('applicantDash.guidelinesModal.contactTitle')}
                </h4>
                <p className="text-xs text-slate-600">
                  {t('applicantDash.guidelinesModal.contactSub')}
                </p>
                <div className="mt-2 flex flex-wrap gap-4 text-xs font-semibold text-sky-700">
                  <span>{t('applicantDash.guidelinesModal.tel')}</span>
                  <span>{t('applicantDash.guidelinesModal.email')}</span>
                  <span>{t('applicantDash.guidelinesModal.location')}</span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setShowGuidelineModal(false)}
                className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs transition cursor-pointer"
              >
                {t('applicantDash.guidelinesModal.understandBtn')}
              </button>
            </div>

          </div>
        </div>
      )}
    </>
  );
};
