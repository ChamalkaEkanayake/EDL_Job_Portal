import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import {
  AlertTriangle,
  Bookmark,
  Briefcase,
  Check,
  CheckCircle2,
  FileText,
  GraduationCap,
  HelpCircle,
  Loader2,
  ShieldAlert,
  Trash2,
  UserX,
  X,
} from 'lucide-react';
import type { ApplicantApplication, CandidateProfile } from '../../data/mockRecruitmentData';
import type { JobVacancy } from '../../types';
import { deleteAccountFromBackend } from '../../utils/portalStorage';

type DeletePhase = 'confirm' | 'deleting' | 'completed';

interface DeleteAccountModalProps {
  isOpen: boolean;
  profile: CandidateProfile;
  applications: ApplicantApplication[];
  savedVacancies: JobVacancy[];
  supportTicketsCount: number;
  notificationsCount: number;
  hasAvatar: boolean;
  onClose: () => void;
  onDeletedComplete: () => void;
}

const DELETION_ANIMATION_STEPS = [
  'Removing submitted vacancy applications & timelines...',
  'Clearing document vault, qualifications & profile photo...',
  'Deleting support inquiries, saved jobs & push tokens...',
  'Erasing account permanently from EDL Job Portal...',
];

const STATUS_BADGE_MAP: Record<string, string> = {
  Submitted: 'bg-sky-50 text-sky-700 border-sky-200',
  'Under HR Review': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Requires Further Information': 'bg-amber-50 text-amber-700 border-amber-200',
  Eligible: 'bg-teal-50 text-teal-700 border-teal-200',
  Shortlisted: 'bg-purple-50 text-purple-700 border-purple-200',
  'Forwarded to Director Board': 'bg-violet-50 text-violet-700 border-violet-200',
  Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Ineligible: 'bg-rose-50 text-rose-700 border-rose-200',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const DeleteAccountModal: React.FC<DeleteAccountModalProps> = ({
  isOpen,
  profile,
  applications,
  savedVacancies,
  supportTicketsCount,
  notificationsCount,
  hasAvatar,
  onClose,
  onDeletedComplete,
}) => {
  const [phase, setPhase] = useState<DeletePhase>('confirm');
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  if (!isOpen) return null;

  const uploadedDocsCount = profile.documents.filter((d) => Boolean(d.fileName)).length;

  const sleep = (ms: number) =>
    new Promise<void>((resolve) => {
      const id = window.setTimeout(resolve, ms);
      timersRef.current.push(id);
    });

  const handleConfirmDelete = async () => {
    clearTimers();
    setErrorMsg('');
    setPhase('deleting');
    setActiveStepIndex(0);

    // Step animation progression alongside live backend account deletion
    const step1 = window.setTimeout(() => setActiveStepIndex(1), 550);
    const step2 = window.setTimeout(() => setActiveStepIndex(2), 1100);
    const step3 = window.setTimeout(() => setActiveStepIndex(3), 1650);
    timersRef.current.push(step1, step2, step3);

    try {
      await Promise.all([deleteAccountFromBackend(profile.email), sleep(2350)]);
      setActiveStepIndex(DELETION_ANIMATION_STEPS.length);
      setPhase('completed');

      const redirectTimer = window.setTimeout(() => {
        onDeletedComplete();
      }, 1500);
      timersRef.current.push(redirectTimer);
    } catch (err) {
      clearTimers();
      let msg = 'Could not permanently delete account. Please ensure the backend server is running.';
      if (axios.isAxiosError(err)) {
        const serverMsg = (err.response?.data as { message?: string } | undefined)?.message;
        if (serverMsg) msg = serverMsg;
      }
      setPhase('confirm');
      setActiveStepIndex(0);
      setErrorMsg(msg);
    }
  };

  const progressPercent =
    phase === 'completed'
      ? 100
      : Math.min(96, Math.round(((activeStepIndex + 1) / DELETION_ANIMATION_STEPS.length) * 100));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div
        className="fixed inset-0"
        onClick={() => {
          if (phase === 'confirm') onClose();
        }}
      />

      <div className="relative z-10 w-full max-w-2xl bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* PHASE 1: Confirmation + Registered Vacancies + Activity Summary */}
        {phase === 'confirm' && (
          <>
            <div className="px-6 py-4 border-b border-rose-100 bg-rose-50/70 flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-100 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0 mt-0.5">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Are you sure you want to delete your account?
                  </h3>
                  <p className="text-xs text-rose-700 mt-0.5 leading-relaxed">
                    This will permanently delete <strong>{profile.email}</strong> from the EDL Job
                    Portal. This action cannot be undone.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-white/80 transition cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 flex-1">
              {errorMsg && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                  {errorMsg}
                </div>
              )}

              {/* Registered / Applied Vacancies */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <Briefcase className="w-3.5 h-3.5 text-rose-600" />
                    <span>Currently Registered Vacancies ({applications.length})</span>
                  </h4>
                  {savedVacancies.length > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                      <Bookmark className="w-3 h-3" />
                      {savedVacancies.length} Saved
                    </span>
                  )}
                </div>

                {applications.length === 0 ? (
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500">
                    You do not have any submitted job applications right now.
                  </div>
                ) : (
                  <div className="max-h-44 overflow-y-auto space-y-2 pr-1">
                    {applications.map((app) => (
                      <div
                        key={app.id}
                        className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {app.jobTitle}{' '}
                            <span className="text-slate-500 font-semibold">({app.jobCode})</span>
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {app.department} • Ref:{' '}
                            <span className="font-mono font-semibold text-slate-700">
                              {app.referenceNo}
                            </span>
                          </p>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${
                            STATUS_BADGE_MAP[app.status] ||
                            'bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          {app.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {savedVacancies.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {savedVacancies.map((v) => (
                      <span
                        key={v.id}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50/70 border border-amber-200/80 text-[11px] font-medium text-amber-800"
                      >
                        <Bookmark className="w-3 h-3 shrink-0" />
                        {v.title} ({v.jobCode})
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* System Activities To Be Permanently Removed */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
                  <span>Deleting your account will permanently erase these system activities:</span>
                </h4>

                <div className="rounded-2xl border border-rose-200/80 bg-rose-50/40 divide-y divide-rose-100">
                  <div className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
                    <span className="flex items-center gap-2 text-slate-700 font-medium">
                      <UserX className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>
                        Candidate Profile, Identity (NIC), Map Coordinates
                        {hasAvatar ? ' & Profile Photo' : ''}
                      </span>
                    </span>
                    <span className="text-[11px] font-bold text-rose-700 shrink-0">Wiped</span>
                  </div>

                  <div className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
                    <span className="flex items-center gap-2 text-slate-700 font-medium">
                      <GraduationCap className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>Academic Qualifications &amp; Work Experience History</span>
                    </span>
                    <span className="text-[11px] font-bold text-rose-700 shrink-0">
                      {profile.education.length + profile.experience.length} record(s)
                    </span>
                  </div>

                  <div className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
                    <span className="flex items-center gap-2 text-slate-700 font-medium">
                      <FileText className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>Document Vault Uploads &amp; Application Attachments</span>
                    </span>
                    <span className="text-[11px] font-bold text-rose-700 shrink-0">
                      {uploadedDocsCount} file(s)
                    </span>
                  </div>

                  <div className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
                    <span className="flex items-center gap-2 text-slate-700 font-medium">
                      <Briefcase className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>
                        Active &amp; Past Job Applications, Timelines, Exam Call Letters &amp; Marks
                      </span>
                    </span>
                    <span className="text-[11px] font-bold text-rose-700 shrink-0">
                      {applications.length} application(s)
                    </span>
                  </div>

                  <div className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
                    <span className="flex items-center gap-2 text-slate-700 font-medium">
                      <HelpCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>
                        Support Helpdesk Inquiries, Saved Jobs &amp; Push Notification Subscriptions
                      </span>
                    </span>
                    <span className="text-[11px] font-bold text-rose-700 shrink-0">
                      {supportTicketsCount} ticket(s) • {notificationsCount} alert(s)
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/60 flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition cursor-pointer"
              >
                Cancel, Keep My Account
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>OK, Permanently Delete Account</span>
              </button>
            </div>
          </>
        )}

        {/* PHASE 2: Animated Multi-Step Deletion Sequence */}
        {phase === 'deleting' && (
          <div className="p-8 sm:p-10 flex flex-col items-center text-center space-y-6">
            {/* Animated Pulse + Orbiting Ring + Trash Shield */}
            <div className="relative w-24 h-24 flex items-center justify-center">
              <span className="absolute inset-0 rounded-full bg-rose-500/20 animate-edl-ring-pulse" />
              <span
                className="absolute inset-1 rounded-full border-2 border-dashed border-rose-400/70 animate-edl-spin-slow"
                aria-hidden="true"
              />
              <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-lg shadow-rose-500/30 flex items-center justify-center">
                <Trash2 className="w-7 h-7 animate-pulse" />
              </div>
            </div>

            <div className="space-y-1 max-w-md">
              <h3 className="text-lg font-bold text-slate-900">
                Permanently Deleting Your Account...
              </h3>
              <p className="text-xs text-slate-500">
                Removing your profile, applications, and all system records from PostgreSQL.
              </p>
            </div>

            {/* Smooth Gradient Progress Bar */}
            <div className="w-full max-w-md space-y-2">
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200/70">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 via-rose-500 to-red-600 transition-all duration-500 ease-out"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <p className="text-[11px] font-semibold text-rose-600">{progressPercent}% complete</p>
            </div>

            {/* Animated Checklist of Steps Being Erased */}
            <div className="w-full max-w-md space-y-2 text-left">
              {DELETION_ANIMATION_STEPS.map((label, idx) => {
                const isDone = idx < activeStepIndex;
                const isCurrent = idx === activeStepIndex;
                return (
                  <div
                    key={label}
                    className={`px-3.5 py-2.5 rounded-xl border text-xs flex items-center gap-2.5 transition-all duration-300 ${
                      isDone
                        ? 'bg-rose-50/60 border-rose-200 text-slate-400 animate-edl-shred-fade'
                        : isCurrent
                        ? 'bg-amber-50/70 border-amber-300 text-slate-900 font-semibold shadow-2xs'
                        : 'bg-slate-50 border-slate-200/70 text-slate-400'
                    }`}
                  >
                    {isDone ? (
                      <Check className="w-4 h-4 text-rose-500 shrink-0" />
                    ) : isCurrent ? (
                      <Loader2 className="w-4 h-4 text-amber-600 animate-spin shrink-0" />
                    ) : (
                      <span className="w-4 h-4 rounded-full border border-slate-300 shrink-0" />
                    )}
                    <span className={isDone ? 'line-through' : ''}>{label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* PHASE 3: Pop-In Completed Farewell Screen */}
        {phase === 'completed' && (
          <div className="p-8 sm:p-12 flex flex-col items-center text-center space-y-4">
            <div className="w-20 h-20 rounded-full bg-emerald-50 border-2 border-emerald-200 text-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-500/15 animate-edl-pop-in">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <div className="space-y-1.5 max-w-md animate-edl-pop-in">
              <h3 className="text-lg font-bold text-slate-900">Account Permanently Deleted</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Your EDL Job Portal account and all associated recruitment activities have been
                completely removed from the system. Redirecting to login...
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
