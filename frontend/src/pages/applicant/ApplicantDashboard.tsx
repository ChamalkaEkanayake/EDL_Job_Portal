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
import { type ApplicantApplication } from '../../data/mockRecruitmentData';
import {
  getPortalSettings,
  getApplicantApplications,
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
      tag: 'GAZETTE NOTICE',
      tagColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      title: 'Gazette No. 2,381 — Competitive Examination Dates Confirmed',
      date: '2026-11-25',
      division: 'Transmission & Generation Divisions',
      description:
        'Electricity Distribution Lanka (EDL) has officially scheduled the Written Competitive Aptitude Examination for Electrical and Civil Engineering candidates on 15th December 2026. Hall admissions are now active on eligible candidate profiles.',
      important: true,
      pdfRef: 'Gazette-2381-EDL.pdf',
    },
    {
      id: 'not-2',
      tag: 'EXAM VENUE UPDATE',
      tagColor: 'bg-sky-50 text-sky-700 border-sky-200',
      title: 'Colombo & Kandy Exam Centres: Reporting & Biometrics Procedure',
      date: '2026-11-22',
      division: 'Castlereagh Complex & Regional Auditoriums',
      description:
        'All shortlisted candidates must report at least 30 minutes prior to scheduled start time. Original National Identity Card (NIC) or valid Sri Lankan passport is strictly mandatory for biometric identity clearance.',
      important: false,
      pdfRef: 'Exam-Centre-Guidelines.pdf',
    },
    {
      id: 'not-3',
      tag: 'PUBLIC ADVISORY',
      tagColor: 'bg-amber-50 text-amber-800 border-amber-200',
      title: 'Anti-Fraud & Zero Application Fee Policy Notice',
      date: '2026-11-18',
      division: 'EDL Vigilance & Statutory Selection Directorate',
      description:
        'EDL recruitment is 100% merit-based and completely free. The Board never requests deposits, processing fees, or third-party agent appointments. Report fraudulent solicitors immediately to EDL Hotline 1987.',
      important: false,
      pdfRef: 'Anti-Fraud-Advisory.pdf',
    },
  ];

  // Frequently Asked Questions for Candidates
  const faqItems = [
    {
      q: 'How do I download my Official Exam Call Letter (Admission Slip)?',
      a: 'Once your application has been verified by the HR Scrutiny Committee and certified as "Eligible", your examination call letter will be generated. You can download the official admission PDF directly from your Overview and print it for examination day verification.',
      category: 'Exam & Admission',
    },
    {
      q: 'What if my degree certificate is not yet JP (Justice of the Peace) attested?',
      a: 'You can submit an initial scanned copy to meet the closing deadline. However, if your application status changes to "Requires Further Information", you must upload a certified true copy bearing an official Justice of the Peace (JP) or Attorney-at-Law seal before the notified deadline.',
      category: 'Documents & Verification',
    },
    {
      q: 'What documents are mandatory to bring into the Examination Hall?',
      a: 'You must carry: 1) Your original National Identity Card (NIC) or valid Sri Lankan Passport, 2) A clear printed copy of the EDL Call Letter/Admission Slip, and 3) Standard blue or black writing pens. Calculators, smartwatches, and phones are strictly prohibited.',
      category: 'Exam Day Guidelines',
    },
    {
      q: 'Can I apply for multiple EDL vacancies simultaneously?',
      a: 'Yes. You may apply for more than one vacancy provided you satisfy the individual Scheme of Recruitment (SOR) and age criteria specified for each post. Each application will receive a distinct tracking reference number (e.g., EDL-2026-EE04).',
      category: 'Application Rules',
    },
    {
      q: 'Does EDL charge any processing or interview fees?',
      a: 'Absolutely not. EDL never charges application, processing, or interview fees at any phase of recruitment. All selections are strictly merit-based. Beware of any unauthorized third parties claiming to represent Electricity Distribution Lanka (EDL).',
      category: 'Recruitment Policy',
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
    if (!dateStr) return 'Scheduled';
    const target = new Date(`${dateStr}T00:00:00`);
    const now = new Date();
    const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diffDays = Math.ceil((target.getTime() - todayMidnight.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays > 1) return `In ${diffDays} days`;
    if (diffDays === 1) return 'Tomorrow';
    if (diffDays === 0) return 'Today';
    return dateStr;
  };

  // Status step labels conforming to the official EDL recruitment workflow
  const workflowSteps = [
    { label: 'Submitted', desc: 'Application received' },
    { label: 'HR Screening', desc: 'Eligibility & documents' },
    { label: 'Shortlisted', desc: 'Passed evaluation' },
    { label: 'Director Board', desc: 'Interview & review' },
    { label: 'Approved', desc: 'Final appointment' },
  ];

  return (
    <>
      <div className="space-y-6 max-w-7xl mx-auto pb-12">
        {/* 1. Header & Welcome Area */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              {t('applicantDash.welcomeBack')}, {currentUser?.name?.trim().split(/\s+/)[0] || 'Applicant'}!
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
              title="Dismiss notice"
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
                <div className="rounded-lg border border-amber-200 border-l-4 border-l-amber-500 bg-amber-50/60 p-3.5 flex flex-col justify-between gap-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 mt-0.5">
                        <AlertTriangle className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-200/80 text-amber-950">
                            Action Required
                          </span>
                          <span className="text-[11px] font-mono font-bold text-amber-900">
                            {actionRequiredApp.referenceNo}
                          </span>
                        </div>
                        <h3 className="text-xs sm:text-sm font-bold text-slate-900 mt-1 truncate">
                          {actionRequiredApp.requestedDocLabel || 'Supporting Document Clarification Needed'}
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
                <div className="rounded-lg border border-sky-200 border-l-4 border-l-sky-600 bg-sky-50/60 p-3.5 flex flex-col justify-between gap-2.5">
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
                <div className="rounded-lg border border-emerald-200 border-l-4 border-l-emerald-500 bg-emerald-50/60 p-3.5 flex flex-col justify-between gap-2.5">
                  <div className="flex items-start gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-600 text-white">
                        Board Approved • {approvedApp.referenceNo}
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
                  <div className="rounded-lg border border-slate-200 border-l-4 border-l-sky-600 bg-slate-50/70 p-4 flex items-center justify-between gap-3 h-full">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">All Candidate Tasks Up to Date</h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        No urgent uploads pending. Browse active EDL vacancies to apply.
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
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-white hover:border-sky-300 hover:shadow-xs transition p-3.5 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <div className="w-8 h-8 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                    <Printer className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200/80">
                    {callLetterApp?.callLetter ? callLetterApp.callLetter.date : 'None'}
                  </span>
                </div>
                <div className="mt-2.5">
                  <p className="text-xs font-bold text-slate-900">{t('applicantDash.callLetterTile')}</p>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">
                    {callLetterApp ? callLetterApp.referenceNo : 'No scheduled exam yet'}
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
                      <span>Print PDF</span>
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
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-white hover:border-amber-300 hover:shadow-xs transition p-3.5 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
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
                      ? `${actionRequiredApps[0].referenceNo} needs PDF`
                      : 'All documents clear'}
                  </p>
                </div>
                <div className="mt-2.5 pt-2 border-t border-slate-200/70">
                  <Link
                    to="/applicant/applications"
                    className="text-[11px] font-bold text-amber-700 hover:text-amber-900 inline-flex items-center gap-1"
                  >
                    <span>Manage Uploads</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>

              {/* Square Tile 3: Board Approved Offers */}
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-white hover:border-emerald-300 hover:shadow-xs transition p-3.5 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <span className="text-sm font-black px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                    {approvedApps.length}
                  </span>
                </div>
                <div className="mt-2.5">
                  <p className="text-xs font-bold text-slate-900">{t('applicantDash.boardApprovedTile')}</p>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">
                    {approvedApp ? approvedApp.referenceNo : 'Awaiting Board review'}
                  </p>
                </div>
                <div className="mt-2.5 pt-2 border-t border-slate-200/70">
                  <Link
                    to="/applicant/applications"
                    className="text-[11px] font-bold text-emerald-700 hover:text-emerald-900 inline-flex items-center gap-1"
                  >
                    <span>View Offer Status</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>

              {/* Square Tile 4: Profile & Helpdesk */}
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-white hover:border-indigo-300 hover:shadow-xs transition p-3.5 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200/80">
                    85% Ready
                  </span>
                </div>
                <div className="mt-2.5">
                  <p className="text-xs font-bold text-slate-900">{t('applicantDash.vaultSupportTile')}</p>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">
                    Hotline: 1987 / Certified PDFs
                  </p>
                </div>
                <div className="mt-2.5 pt-2 border-t border-slate-200/70">
                  <Link
                    to="/applicant/profile"
                    className="text-[11px] font-bold text-indigo-700 hover:text-indigo-900 inline-flex items-center gap-1"
                  >
                    <span>Update Vault</span>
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
          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-xs transition">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">{t('applicantDash.totalApplications')}</span>
              <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
                <FileText className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-slate-900 leading-tight">
              {applications.length}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Active in 2026 recruitment cycle
            </p>
          </div>

          {/* Stat 2: Active Stage */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-xs transition">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Current Pipeline Stage</span>
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <div className="text-xl font-bold text-amber-600 leading-tight truncate">
              {selectedApplication?.status || 'No Active Submissions'}
            </div>
            <p className="text-xs text-slate-500 mt-1 truncate">
              {selectedApplication?.jobTitle?.split('(')[0] || 'Check available vacancies below'}
            </p>
          </div>

          {/* Stat 3: Profile Readiness */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-xs transition">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Profile Completeness</span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <FileCheck2 className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <div className="text-2xl font-black text-slate-900 leading-tight">85%</div>
              <span className="text-xs font-semibold text-emerald-600">Verified</span>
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
                Multi-tier recruitment review process (HR, Technical Board, Executive Approval)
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
                    {app.status}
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
                    Ref: {selectedApplication.referenceNo}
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
                    <span>Applied on: <strong className="text-slate-700">{selectedApplication.appliedDate}</strong></span>
                  </div>
                </div>

                <div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold shadow-2xs">
                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                    {selectedApplication.status}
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
                <strong className="font-bold text-sky-900">Latest Review Remarks: </strong>
                <span className="text-sky-800 leading-relaxed">{selectedApplication.statusRemark}</span>
              </div>
            </div>
          )}

          {/* Attached Supporting Documents */}
          {selectedApplication?.documentsSubmitted && selectedApplication.documentsSubmitted.length > 0 && (
            <div className="pt-2">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2.5">
                Verified Documents on File:
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {selectedApplication.documentsSubmitted.map((doc) => (
                  <div
                    key={doc}
                    className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 transition"
                  >
                    <div className="flex items-center gap-2 truncate">
                      <FileText className="w-4 h-4 text-sky-600 shrink-0" />
                      <span className="text-xs font-medium text-slate-800 truncate">{doc}</span>
                    </div>
                    <button
                      onClick={() => alert(`Downloading verified copy of ${doc}`)}
                      title="Download verified PDF"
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
                <span>Official Bulletins & Applicant Helpdesk</span>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  Direct from EDL Directorate
                </span>
              </h2>
              <p className="text-xs text-slate-500">
                Statutory recruitment circulars, examination schedules, and frequently asked candidate questions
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
                    Live Feed
                  </span>
                </div>

                <div className="space-y-3">
                  {edlNotices.map((notice) => (
                    <div
                      key={notice.id}
                      className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 hover:bg-slate-50/90 transition space-y-2"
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
                          onClick={() => alert(`Downloading circular reference: ${notice.pdfRef}`)}
                          className="font-semibold text-sky-600 hover:text-sky-700 hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <Download className="w-3 h-3" />
                          <span>Circular PDF</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-3 bg-amber-50/70 rounded-xl border border-amber-200/70 text-[11px] text-amber-900 flex items-start gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Official Notice:</strong> Gazette circulars are formally archived at Sri Lanka Department of Government Printing (documents.gov.lk).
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
                    5 Guides
                  </span>
                </div>

                {/* FAQ Accordion List */}
                <div className="space-y-2.5">
                  {faqItems.map((item, idx) => {
                    const isOpen = activeFaqIndex === idx;
                    return (
                      <div
                        key={item.q}
                        className={`rounded-xl border transition overflow-hidden ${isOpen
                          ? 'border-sky-300 bg-sky-50/20 shadow-2xs'
                          : 'border-slate-200/90 bg-white hover:border-slate-300'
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
                              Category: {item.category}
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
                    EDL Recruitment Support Helpline:
                  </span>
                  <Link
                    to="/applicant/support"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-600 hover:text-sky-800 hover:underline"
                  >
                    <span>Submit Support Inquiry</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div className="flex items-center gap-1.5 text-slate-700">
                    <Phone className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                    <span>Hotline: <strong>1987</strong> / 011 242 2255</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-700">
                    <Mail className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                    <span>Email: <strong>recruitment@edl.lk</strong></span>
                  </div>
                </div>
                <p className="text-[10px] text-slate-500 pt-1 border-t border-slate-200/60">
                  Support desk operates Monday to Friday, 08:30 AM – 04:15 PM (excluding public holidays).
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
                    Official Recruitment Guidelines & Instructions
                  </h3>
                  <p className="text-xs text-slate-500">Electricity Distribution Lanka (EDL) • 2026/2027 Recruitment Cycle</p>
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
                <h4 className="font-bold text-sky-900 text-sm mb-1">General Applicant Eligibility</h4>
                <p className="text-slate-700 text-xs">
                  Applicants must be citizens of Sri Lanka, aged 18 years or above as of the closing date specified in the vacancy notification.
                </p>
              </div>

              <div className="space-y-3">
                <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider">Key Instructions:</h4>
                <ul className="space-y-2 list-disc pl-5 text-xs text-slate-700">
                  <li>
                    <strong>Document Uploads:</strong> Certified true copies of Degree/Diploma certificates, GCE O/L and A/L certificates, and National Identity Card (NIC) must be uploaded as clear, legible PDF files under 5MB.
                  </li>
                  <li>
                    <strong>Scheme of Recruitment (SOR):</strong> Shortlisting is strictly executed according to the approved EDL Scheme of Recruitment. Applications with missing or unverified documents will be rejected at the preliminary screening stage.
                  </li>
                  <li>
                    <strong>Zero Fee Policy:</strong> Electricity Distribution Lanka (EDL) never requests cash deposits or application processing fees. Any request for payment should be reported immediately.
                  </li>
                  <li>
                    <strong>Communication:</strong> Official call letters for written examinations and interviews will be published on your candidate dashboard and sent to your registered email address.
                  </li>
                </ul>
              </div>

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                <h4 className="font-bold text-slate-900 text-xs mb-1">Recruitment Helpdesk Contact</h4>
                <p className="text-xs text-slate-600">
                  For technical queries or recruitment clarifications:
                </p>
                <div className="mt-2 flex flex-wrap gap-4 text-xs font-semibold text-sky-700">
                  <span>Telephone: (011) 232 4471</span>
                  <span>Email: hr.recruitment@edl.lk</span>
                  <span>Location: EDL Head Office, Sir Chittampalam A. Gardiner Mawatha, Colombo 02</span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setShowGuidelineModal(false)}
                className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs transition cursor-pointer"
              >
                I Understand
              </button>
            </div>

          </div>
        </div>
      )}
    </>
  );
};
