import {
  MOCK_SYSTEM_USERS,
  MOCK_DEPARTMENTS,
  MOCK_AUDIT_LOGS,
  MOCK_VACANCIES,
  MOCK_HR_APPLICATIONS,
  MOCK_APPLICATIONS,
  MOCK_CANDIDATE_PROFILE,
  DEFAULT_PORTAL_SETTINGS,
  DEFAULT_NOTIFICATION_TEMPLATES,
  type SystemUser,
  type DepartmentItem,
  type AuditLogEntry,
  type PortalSettings,
  type NotificationTemplate,
  type ApplicantApplication,
  type CandidateProfile,
} from '../data/mockRecruitmentData';
import type { ApplicationStatus, JobVacancy, HrApplication, UserRole } from '../types';
import { triggerBackendPush } from './firebaseMessaging';

export interface PortalNotification {
  id: string;
  targetRole: UserRole;
  targetEmail?: string;
  title: string;
  category: 'Application' | 'Vacancy' | 'System' | 'Deadline' | 'Approval' | 'Support';
  statusTag: string;
  actionRequired?: boolean;
  actionPath?: string;
  timestamp: string;
  isRead: boolean;
}

export const NOTIFICATIONS_UPDATED_EVENT = 'edl-notifications-updated';
export const SAVED_VACANCIES_UPDATED_EVENT = 'edl-saved-vacancies-updated';
export const SUPPORT_TICKETS_UPDATED_EVENT = 'edl-support-tickets-updated';

const DEFAULT_PORTAL_NOTIFICATIONS: PortalNotification[] = [
  // Applicant
  {
    id: 'notif-app-1',
    targetRole: 'APPLICANT',
    title: 'Document Verification Required: Upload JP-certified Degree copy (EDL-2026-CE12)',
    category: 'Application',
    statusTag: 'Action Required',
    actionRequired: true,
    actionPath: '/applicant/applications',
    timestamp: '11/25/2026, 2:15 PM',
    isRead: false,
  },
  {
    id: 'notif-app-2',
    targetRole: 'APPLICANT',
    title: 'Written Exam Call Letter Ready: Systems & Network Engineer (EDL-2026-IT09)',
    category: 'Approval',
    statusTag: 'Shortlisted',
    actionRequired: true,
    actionPath: '/applicant/applications',
    timestamp: '11/25/2026, 11:20 AM',
    isRead: false,
  },
  {
    id: 'notif-app-3',
    targetRole: 'APPLICANT',
    title: 'Application Ref #EDL-2026-EE04 received and under HR scrutiny',
    category: 'Application',
    statusTag: 'Under HR Review',
    actionPath: '/applicant/applications',
    timestamp: '11/23/2026, 2:39 PM',
    isRead: true,
  },
  // HR Staff
  {
    id: 'notif-hr-1',
    targetRole: 'HR',
    title: 'New Application Pending Scrutiny: Thilina Perera (EDL-2026-DS06)',
    category: 'Application',
    statusTag: 'Pending Scrutiny',
    actionRequired: true,
    actionPath: '/hr/applications',
    timestamp: '11/26/2026, 10:12 AM',
    isRead: false,
  },
  {
    id: 'notif-hr-2',
    targetRole: 'HR',
    title: '2 Shortlisted Candidates Ready for Exam Marks & Board Forwarding',
    category: 'Vacancy',
    statusTag: 'Shortlist Queue',
    actionRequired: true,
    actionPath: '/hr/shortlist',
    timestamp: '11/25/2026, 4:05 PM',
    isRead: false,
  },
  {
    id: 'notif-hr-3',
    targetRole: 'HR',
    title: 'Director Board Ratified Appointment: Lasith Karunaratne (EDL-2026-FN05)',
    category: 'Approval',
    statusTag: 'Board Approved',
    actionPath: '/hr/applications',
    timestamp: '11/24/2026, 5:10 PM',
    isRead: true,
  },
  // Director Board
  {
    id: 'notif-dir-1',
    targetRole: 'DIRECTOR',
    title: '2 Recommended Candidate Dockets Awaiting Final Board Approval',
    category: 'Approval',
    statusTag: 'Board Decision Pending',
    actionRequired: true,
    actionPath: '/director/shortlisted',
    timestamp: '11/26/2026, 1:45 PM',
    isRead: false,
  },
  {
    id: 'notif-dir-2',
    targetRole: 'DIRECTOR',
    title: 'Finance Division Merit Memo Submitted by HR Panel (EDL-2026-FN02)',
    category: 'Application',
    statusTag: 'HR Memo Ready',
    actionRequired: true,
    actionPath: '/director/shortlisted',
    timestamp: '11/25/2026, 3:20 PM',
    isRead: false,
  },
  // System Admin
  {
    id: 'notif-adm-1',
    targetRole: 'ADMIN',
    title: 'Security Alert: Rate-limiter cooldown triggered on hr@edl.lk (5 failed attempts)',
    category: 'System',
    statusTag: 'Security Warning',
    actionRequired: true,
    actionPath: '/admin/dashboard',
    timestamp: '11/25/2026, 9:03 AM',
    isRead: false,
  },
  {
    id: 'notif-adm-2',
    targetRole: 'ADMIN',
    title: 'Recruitment Cycle 2026/2027 Policy & Template Configuration Active',
    category: 'System',
    statusTag: 'System Notice',
    actionPath: '/admin/departments',
    timestamp: '11/24/2026, 2:00 PM',
    isRead: true,
  },
];

export const STORAGE_KEYS = {
  SYSTEM_USERS: 'edl_admin_system_users',
  DEPARTMENTS: 'edl_admin_departments',
  PORTAL_SETTINGS: 'edl_admin_portal_settings',
  AUDIT_LOGS: 'edl_admin_audit_logs',
  NOTIFICATION_TEMPLATES: 'edl_admin_notification_templates',
  HR_VACANCIES: 'edl_hr_vacancies',
  HR_APPLICATIONS: 'edl_hr_applications',
  APPLICANT_APPLICATIONS: 'edl_applicant_applications',
  PORTAL_NOTIFICATIONS: 'edl_portal_notifications',
  NOTIFICATION_PREFERENCES: 'edl_notification_preferences',
  SAVED_VACANCIES: 'edl_saved_vacancies',
  DISMISSED_DEADLINE_NOTIFS: 'edl_dismissed_deadline_notifs',
  SUPPORT_TICKETS: 'edl_support_tickets',
} as const;

export interface NotificationPreferences {
  enabled: boolean;
  applicationUpdates: boolean;
  vacancyAlerts: boolean;
  systemNotices: boolean;
}

export const DEFAULT_NOTIFICATION_PREFS: NotificationPreferences = {
  enabled: true,
  applicationUpdates: true,
  vacancyAlerts: true,
  systemNotices: true,
};

function getPrefStorageKey(email?: string): string {
  const clean = email?.trim().toLowerCase();
  return clean
    ? `${STORAGE_KEYS.NOTIFICATION_PREFERENCES}_${clean}`
    : STORAGE_KEYS.NOTIFICATION_PREFERENCES;
}

export function getNotificationPreferences(email?: string): NotificationPreferences {
  return {
    ...DEFAULT_NOTIFICATION_PREFS,
    ...readJson<Partial<NotificationPreferences>>(
      getPrefStorageKey(email),
      DEFAULT_NOTIFICATION_PREFS
    ),
  };
}

export function saveNotificationPreferences(
  prefs: NotificationPreferences,
  email?: string
): void {
  writeJson(getPrefStorageKey(email), prefs);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(NOTIFICATIONS_UPDATED_EVENT));
  }
}

export function isCategoryEnabled(
  category: PortalNotification['category'],
  prefs: NotificationPreferences
): boolean {
  if (!prefs.enabled) return false;
  if (category === 'Vacancy' || category === 'Deadline') return prefs.vacancyAlerts;
  if (category === 'System') return prefs.systemNotices;
  if (category === 'Application' || category === 'Approval') return prefs.applicationUpdates;
  return true;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    let raw = localStorage.getItem(key);
    if (!raw && key.startsWith('edl_')) {
      raw = localStorage.getItem(key.replace(/^edl_/, 'ceb_'));
    }
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export function getSystemUsers(): SystemUser[] {
  return readJson<SystemUser[]>(STORAGE_KEYS.SYSTEM_USERS, MOCK_SYSTEM_USERS);
}

export function saveSystemUsers(users: SystemUser[]): void {
  writeJson(STORAGE_KEYS.SYSTEM_USERS, users);
}

export function getDepartments(): DepartmentItem[] {
  return readJson<DepartmentItem[]>(STORAGE_KEYS.DEPARTMENTS, MOCK_DEPARTMENTS);
}

export function saveDepartments(departments: DepartmentItem[]): void {
  writeJson(STORAGE_KEYS.DEPARTMENTS, departments);
}

export function getPortalSettings(): PortalSettings {
  return {
    ...DEFAULT_PORTAL_SETTINGS,
    ...readJson<Partial<PortalSettings>>(STORAGE_KEYS.PORTAL_SETTINGS, DEFAULT_PORTAL_SETTINGS),
  };
}

export function savePortalSettings(settings: PortalSettings): void {
  writeJson(STORAGE_KEYS.PORTAL_SETTINGS, settings);
}

export function getNotificationTemplates(): NotificationTemplate[] {
  return readJson<NotificationTemplate[]>(
    STORAGE_KEYS.NOTIFICATION_TEMPLATES,
    DEFAULT_NOTIFICATION_TEMPLATES
  );
}

export function saveNotificationTemplates(templates: NotificationTemplate[]): void {
  writeJson(STORAGE_KEYS.NOTIFICATION_TEMPLATES, templates);
}

export function getAuditLogs(): AuditLogEntry[] {
  return readJson<AuditLogEntry[]>(STORAGE_KEYS.AUDIT_LOGS, MOCK_AUDIT_LOGS);
}

export function getHrVacancies(): JobVacancy[] {
  return readJson<JobVacancy[]>(STORAGE_KEYS.HR_VACANCIES, MOCK_VACANCIES);
}

export function saveHrVacancies(vacancies: JobVacancy[]): void {
  writeJson(STORAGE_KEYS.HR_VACANCIES, vacancies);
}

export function getHrApplications(): HrApplication[] {
  return readJson<HrApplication[]>(STORAGE_KEYS.HR_APPLICATIONS, MOCK_HR_APPLICATIONS);
}

export function saveHrApplications(applications: HrApplication[]): void {
  writeJson(STORAGE_KEYS.HR_APPLICATIONS, applications);
}

function getStepIndexForStatus(status: ApplicationStatus): number {
  switch (status) {
    case 'Submitted':
      return 0;
    case 'Under HR Review':
    case 'Requires Further Information':
    case 'Eligible':
    case 'Ineligible':
      return 1;
    case 'Shortlisted':
      return 2;
    case 'Forwarded to Director Board':
      return 3;
    case 'Approved':
    case 'Rejected':
      return 4;
    default:
      return 0;
  }
}

export function getApplicantApplications(candidateEmail?: string): ApplicantApplication[] {
  const baseApps = readJson<ApplicantApplication[]>(
    STORAGE_KEYS.APPLICANT_APPLICATIONS,
    MOCK_APPLICATIONS
  );
  const hrApps = getHrApplications();
  const cleanEmail = candidateEmail?.trim().toLowerCase();

  return baseApps.map((app) => {
    const matchedHr = hrApps.find(
      (hr) =>
        hr.referenceNo === app.referenceNo &&
        (!cleanEmail || hr.candidateEmail.toLowerCase() === cleanEmail)
    );
    if (!matchedHr) return app;

    return {
      ...app,
      status: matchedHr.status,
      statusRemark: matchedHr.boardRemarks || matchedHr.statusRemark || app.statusRemark,
      currentStepIndex: getStepIndexForStatus(matchedHr.status),
      requestedDocLabel: matchedHr.requestedDocLabel ?? app.requestedDocLabel,
      requestedInfoNote: matchedHr.requestedInfoNote ?? app.requestedInfoNote,
      callLetter: matchedHr.callLetter
        ? {
            type: matchedHr.callLetter.type,
            date: matchedHr.callLetter.date,
            time: matchedHr.callLetter.time,
            venue: matchedHr.callLetter.venue,
            instructions: matchedHr.callLetter.instructions || [],
          }
        : app.callLetter,
    };
  });
}

export function saveApplicantApplications(applications: ApplicantApplication[]): void {
  writeJson(STORAGE_KEYS.APPLICANT_APPLICATIONS, applications);
}

export type BoardDecisionType = 'Approved' | 'Rejected' | 'Returned to HR';

export function recordDirectorBoardDecisions(input: {
  applicationIds: string[];
  decision: BoardDecisionType;
  boardRemarks: string;
  actorName: string;
  actorRole?: UserRole;
}): HrApplication[] {
  const hrApps = getHrApplications();
  const nextStatus: ApplicationStatus =
    input.decision === 'Returned to HR' ? 'Shortlisted' : input.decision;
  const nowLabel = formatNowTimestamp();
  const affectedRefs: { ref: string; name: string; email: string }[] = [];

  const updatedHr = hrApps.map((app) => {
    if (!input.applicationIds.includes(app.id)) return app;
    affectedRefs.push({
      ref: app.referenceNo,
      name: app.candidateName,
      email: app.candidateEmail,
    });
    const statusRemark =
      input.decision === 'Approved'
        ? 'Appointment confirmed by EDL Director Board. Official offer letter queued for dispatch.'
        : input.decision === 'Rejected'
        ? 'Application declined following Director Board evaluation.'
        : `Returned to HR Selection Panel by Director Board: ${input.boardRemarks}`;
    return {
      ...app,
      status: nextStatus,
      boardRemarks: input.boardRemarks,
      statusRemark,
    };
  });

  saveHrApplications(updatedHr);

  // Sync timeline event to APPLICANT_APPLICATIONS if present
  const applicantApps = readJson<ApplicantApplication[]>(
    STORAGE_KEYS.APPLICANT_APPLICATIONS,
    MOCK_APPLICATIONS
  );
  const affectedRefSet = new Set(affectedRefs.map((r) => r.ref));
  const updatedApplicantApps = applicantApps.map((app) => {
    if (!affectedRefSet.has(app.referenceNo)) return app;
    const timelineTitle =
      input.decision === 'Approved'
        ? 'Director Board Appointment Ratified'
        : input.decision === 'Rejected'
        ? 'Director Board Final Decision'
        : 'Returned to HR Panel for Review';
    return {
      ...app,
      status: nextStatus,
      statusRemark: input.boardRemarks,
      currentStepIndex: getStepIndexForStatus(nextStatus),
      timeline: [
        ...(app.timeline || []),
        {
          id: `tl-board-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          date: nowLabel,
          status: nextStatus,
          title: timelineTitle,
          note: input.boardRemarks,
          actor: `${input.actorName} (Director Board)`,
        },
      ],
    };
  });
  saveApplicantApplications(updatedApplicantApps);

  // Notifications & Audit logs
  affectedRefs.forEach(({ ref, name, email }) => {
    if (input.decision !== 'Returned to HR') {
      pushNotification({
        targetRole: 'APPLICANT',
        targetEmail: email,
        title: `Board Decision (${ref}): Your application is ${input.decision}`,
        category: 'Approval',
        statusTag: input.decision,
        actionRequired: input.decision === 'Approved',
        actionPath: '/applicant/applications',
      });
    }
    pushNotification({
      targetRole: 'HR',
      title:
        input.decision === 'Returned to HR'
          ? `Director Board Returned Docket: ${name} (${ref}) for HR Review`
          : `Director Board ${input.decision} ${name} (${ref})`,
      category: 'Approval',
      statusTag:
        input.decision === 'Returned to HR' ? 'Returned by Board' : `Board ${input.decision}`,
      actionRequired: input.decision === 'Returned to HR',
      actionPath: input.decision === 'Returned to HR' ? '/hr/shortlist' : '/hr/applications',
    });
    appendAuditLog({
      actorName: input.actorName,
      actorRole: input.actorRole || 'DIRECTOR',
      action:
        input.decision === 'Approved'
          ? 'Board Approval Granted'
          : input.decision === 'Rejected'
          ? 'Board Rejected Candidate'
          : 'Board Returned Docket to HR',
      target: `Application ${ref} (${name})`,
      category: 'RECRUITMENT',
      severity: 'INFO',
      details: input.boardRemarks,
    });
  });

  return updatedHr;
}

export interface SubmitApplicationInput {
  vacancy: JobVacancy;
  candidateName: string;
  candidateEmail: string;
  qualificationSummary?: string;
  experienceYears?: number;
  documentsSubmitted?: string[];
}

export function submitApplicantApplication(input: SubmitApplicationInput): {
  referenceNo: string;
  applicantApp: ApplicantApplication;
} {
  const referenceNo = `EDL-2026-${Math.floor(1000 + Math.random() * 9000)}`;
  const today = new Date().toISOString().slice(0, 10);
  const docs =
    input.documentsSubmitted && input.documentsSubmitted.length > 0
      ? input.documentsSubmitted
      : [
          `CV_${input.candidateName.trim().replace(/\s+/g, '_')}_2026.pdf`,
          'NIC_Certified_Copy.pdf',
          'Academic_Certificates.pdf',
        ];

  const applicantApp: ApplicantApplication = {
    id: `app-${Date.now()}`,
    referenceNo,
    vacancyId: input.vacancy.id,
    jobCode: input.vacancy.jobCode,
    jobTitle: input.vacancy.title,
    department: input.vacancy.department,
    location: input.vacancy.location,
    employmentType: input.vacancy.employmentType,
    appliedDate: today,
    status: 'Submitted',
    statusRemark: 'Online application submitted; awaiting HR preliminary scrutiny.',
    currentStepIndex: 0,
    documentsSubmitted: docs,
    timeline: [
      {
        id: `tl-${Date.now()}`,
        date: `${today} • Just now`,
        status: 'Submitted',
        title: 'Application Submitted',
        note: `Application registered with reference ${referenceNo} via EDL Job Portal.`,
        actor: input.candidateName,
      },
    ],
  };

  const currentApplicantApps = getApplicantApplications(input.candidateEmail);
  saveApplicantApplications([applicantApp, ...currentApplicantApps]);

  // Load candidate profile details if customized in CandidateProfilePage
  const profileKey = `edl_candidate_profile_${input.candidateEmail || 'default'}`;
  const legacyProfileKey = `ceb_candidate_profile_${input.candidateEmail || 'default'}`;
  const savedProfile =
    readJson<CandidateProfile | null>(profileKey, null) ||
    readJson<CandidateProfile>(legacyProfileKey, MOCK_CANDIDATE_PROFILE);

  const hrApp: HrApplication = {
    id: `hr-app-${Date.now()}`,
    referenceNo,
    candidateName: input.candidateName,
    candidateNic: savedProfile.nic || '199724501892',
    candidateEmail: input.candidateEmail,
    candidatePhone: savedProfile.phone || '+94 77 458 9210',
    age: 29,
    gender: savedProfile.gender === 'Male' || savedProfile.gender === 'Female' ? savedProfile.gender : 'Other',
    district: savedProfile.district || 'Colombo',
    vacancyId: input.vacancy.id,
    jobCode: input.vacancy.jobCode,
    jobTitle: input.vacancy.title,
    department: input.vacancy.department,
    appliedDate: today,
    status: 'Submitted',
    statusRemark: 'Newly received application. Pending preliminary document scrutiny.',
    educationSummary:
      input.qualificationSummary?.trim() ||
      savedProfile.education[0]?.title ||
      'Verified academic qualifications on candidate profile',
    experienceYears:
      input.experienceYears !== undefined ? input.experienceYears : 2,
    documents: docs.map((fileName, idx) => ({
      id: `doc-${Date.now()}-${idx}`,
      name: fileName,
      type: idx === 0 ? 'CV' : 'Supporting',
      status: 'Pending',
      size: '1.2 MB',
    })),
  };

  const currentHrApps = getHrApplications();
  saveHrApplications([hrApp, ...currentHrApps]);

  pushNotification({
    targetRole: 'HR',
    title: `New Application Submitted: ${input.candidateName} (${referenceNo})`,
    category: 'Application',
    statusTag: 'Pending Scrutiny',
    actionRequired: true,
    actionPath: '/hr/applications',
  });

  pushNotification({
    targetRole: 'APPLICANT',
    targetEmail: input.candidateEmail,
    title: `Application Ref #${referenceNo} submitted for ${input.vacancy.title}`,
    category: 'Application',
    statusTag: 'Submitted',
    actionPath: '/applicant/applications',
  });

  appendAuditLog({
    actorName: input.candidateName,
    actorRole: 'APPLICANT',
    action: 'Submitted Job Application',
    target: `${referenceNo} (${input.vacancy.title})`,
    category: 'RECRUITMENT',
    severity: 'INFO',
    details: `Submitted ${docs.length} document(s) for ${input.vacancy.jobCode}.`,
  });

  syncSavedVacancyDeadlineNotifications(input.candidateEmail);

  return { referenceNo, applicantApp };
}

export function resubmitApplicantDocuments(
  appId: string,
  uploadedFile: string,
  applicantNote: string,
  actorName: string,
  candidateEmail?: string
): ApplicantApplication[] {
  const currentApps = getApplicantApplications(candidateEmail);
  const target = currentApps.find((a) => a.id === appId);
  const nowLabel = formatNowTimestamp();

  const updatedApplicantApps = currentApps.map((app) => {
    if (app.id !== appId) return app;
    const updatedTimeline = [
      ...(app.timeline || []),
      {
        id: `tl-${Date.now()}`,
        date: nowLabel,
        status: 'Under HR Review' as ApplicationStatus,
        title: 'Requested Document Re-submitted',
        note: applicantNote.trim()
          ? `Uploaded ${uploadedFile}. Applicant note: "${applicantNote.trim()}"`
          : `Uploaded ${uploadedFile} for HR re-verification.`,
        actor: actorName,
      },
    ];
    return {
      ...app,
      status: 'Under HR Review' as ApplicationStatus,
      statusRemark: `Updated document (${uploadedFile}) submitted; queued for HR verification.`,
      currentStepIndex: 1,
      documentsSubmitted: app.documentsSubmitted.includes(uploadedFile)
        ? app.documentsSubmitted
        : [...app.documentsSubmitted, uploadedFile],
      timeline: updatedTimeline,
    };
  });

  saveApplicantApplications(updatedApplicantApps);

  if (target) {
    const hrApps = getHrApplications();
    const updatedHrApps = hrApps.map((hr) => {
      if (hr.referenceNo !== target.referenceNo) return hr;
      const hasDoc = hr.documents.some((d) => d.name === uploadedFile);
      return {
        ...hr,
        status: 'Under HR Review' as ApplicationStatus,
        statusRemark: `Candidate uploaded requested document (${uploadedFile}); awaiting verification.`,
        documents: hasDoc
          ? hr.documents
          : [
              ...hr.documents,
              {
                id: `doc-${Date.now()}`,
                name: uploadedFile,
                type: 'Clarification',
                status: 'Under Review' as const,
                size: '1.1 MB',
              },
            ],
      };
    });
    saveHrApplications(updatedHrApps);

    pushNotification({
      targetRole: 'HR',
      title: `Clarification Document Uploaded: ${target.referenceNo} (${uploadedFile})`,
      category: 'Application',
      statusTag: 'Ready for Re-verification',
      actionRequired: true,
      actionPath: '/hr/applications',
    });

    appendAuditLog({
      actorName,
      actorRole: 'APPLICANT',
      action: 'Re-submitted Requested Document',
      target: `${target.referenceNo} (${uploadedFile})`,
      category: 'RECRUITMENT',
      severity: 'INFO',
      details: applicantNote.trim() || 'Uploaded requested certified document for HR review.',
    });
  }

  return updatedApplicantApps;
}

export function withdrawApplicantApplication(
  appId: string,
  candidateEmail?: string,
  actorName?: string
): ApplicantApplication[] {
  const currentApps = getApplicantApplications(candidateEmail);
  const target = currentApps.find((a) => a.id === appId);
  const nextApplicantApps = currentApps.filter((a) => a.id !== appId);
  saveApplicantApplications(nextApplicantApps);

  if (target) {
    const hrApps = getHrApplications().filter((hr) => hr.referenceNo !== target.referenceNo);
    saveHrApplications(hrApps);

    appendAuditLog({
      actorName: actorName || 'Applicant',
      actorRole: 'APPLICANT',
      action: 'Withdrew Job Application',
      target: `${target.referenceNo} (${target.jobTitle})`,
      category: 'RECRUITMENT',
      severity: 'INFO',
      details: 'Candidate withdrew application during preliminary screening stage.',
    });
  }

  return nextApplicantApps;
}

function formatNowTimestamp(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(
    now.getHours()
  )}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
}

export function appendAuditLog(
  entry: Omit<AuditLogEntry, 'id' | 'timestamp' | 'ipAddress'> & { ipAddress?: string }
): AuditLogEntry[] {
  const current = getAuditLogs();
  const nextEntry: AuditLogEntry = {
    id: `aud-${Date.now().toString().slice(-5)}`,
    timestamp: formatNowTimestamp(),
    ipAddress: entry.ipAddress || '10.24.18.42',
    actorName: entry.actorName,
    actorRole: entry.actorRole,
    action: entry.action,
    target: entry.target,
    category: entry.category,
    severity: entry.severity,
    details: entry.details,
  };
  const next = [nextEntry, ...current];
  writeJson(STORAGE_KEYS.AUDIT_LOGS, next);

  if (entry.severity === 'WARNING' || entry.severity === 'CRITICAL') {
    pushNotification({
      targetRole: 'ADMIN',
      title: `${entry.action}: ${entry.target}`,
      category: 'System',
      statusTag: entry.severity === 'CRITICAL' ? 'Critical Alert' : 'Security Warning',
      actionRequired: true,
      actionPath: '/admin/dashboard',
    });
  }

  return next;
}

function getAllNotifications(): PortalNotification[] {
  return readJson<PortalNotification[]>(
    STORAGE_KEYS.PORTAL_NOTIFICATIONS,
    DEFAULT_PORTAL_NOTIFICATIONS
  );
}

function saveAllNotifications(list: PortalNotification[]): void {
  writeJson(STORAGE_KEYS.PORTAL_NOTIFICATIONS, list);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(NOTIFICATIONS_UPDATED_EVENT));
  }
}

export function getNotificationsForUser(
  role?: UserRole,
  email?: string
): PortalNotification[] {
  if (!role) return [];
  const cleanEmail = email?.trim().toLowerCase();
  const prefs = getNotificationPreferences(email);
  return getAllNotifications().filter(
    (n) =>
      n.targetRole === role &&
      (!n.targetEmail || !cleanEmail || n.targetEmail.toLowerCase() === cleanEmail) &&
      (!prefs.enabled || isCategoryEnabled(n.category, prefs))
  );
}

export function pushNotification(
  input: Omit<PortalNotification, 'id' | 'timestamp' | 'isRead'>
): void {
  const settings = getPortalSettings();
  if (
    input.targetRole === 'APPLICANT' &&
    !settings.automatedCandidateAlerts &&
    !input.actionRequired
  ) {
    return;
  }

  // Respect per-user mute / category settings when targeted or currently active
  const targetPrefs = getNotificationPreferences(input.targetEmail);
  if (input.targetEmail && !isCategoryEnabled(input.category, targetPrefs)) {
    return;
  }

  const nextItem: PortalNotification = {
    ...input,
    id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: new Date().toLocaleString('en-US', {
      month: 'numeric',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }),
    isRead: false,
  };
  saveAllNotifications([nextItem, ...getAllNotifications()]);

  triggerBackendPush({
    targetEmail: input.targetEmail,
    targetRole: input.targetRole,
    title: input.title,
    body: input.statusTag,
    actionPath: input.actionPath,
  });
}

export function markNotificationRead(id: string): void {
  const updated = getAllNotifications().map((n) =>
    n.id === id ? { ...n, isRead: true } : n
  );
  saveAllNotifications(updated);
}

export function removeNotificationById(id: string): void {
  const all = getAllNotifications();
  const target = all.find((n) => n.id === id);
  if (target && id.startsWith('notif-deadline-')) {
    const dismissed = readJson<Record<string, string>>(STORAGE_KEYS.DISMISSED_DEADLINE_NOTIFS, {});
    dismissed[id] = target.statusTag;
    writeJson(STORAGE_KEYS.DISMISSED_DEADLINE_NOTIFS, dismissed);
  }
  const updated = all.filter((n) => n.id !== id);
  saveAllNotifications(updated);
}

export function markAllNotificationsReadForUser(role?: UserRole, email?: string): void {
  if (!role) return;
  const cleanEmail = email?.trim().toLowerCase();
  const updated = getAllNotifications().map((n) => {
    const matches =
      n.targetRole === role &&
      (!n.targetEmail || !cleanEmail || n.targetEmail.toLowerCase() === cleanEmail);
    return matches ? { ...n, isRead: true } : n;
  });
  saveAllNotifications(updated);
}

export function clearNotificationsForUser(role?: UserRole, email?: string): void {
  if (!role) return;
  const cleanEmail = email?.trim().toLowerCase();
  const all = getAllNotifications();
  const dismissed = readJson<Record<string, string>>(STORAGE_KEYS.DISMISSED_DEADLINE_NOTIFS, {});
  let dismissedChanged = false;

  const updated = all.filter((n) => {
    const matches =
      n.targetRole === role &&
      (!n.targetEmail || !cleanEmail || n.targetEmail.toLowerCase() === cleanEmail);
    if (matches && n.id.startsWith('notif-deadline-')) {
      dismissed[n.id] = n.statusTag;
      dismissedChanged = true;
    }
    return !matches;
  });

  if (dismissedChanged) {
    writeJson(STORAGE_KEYS.DISMISSED_DEADLINE_NOTIFS, dismissed);
  }
  saveAllNotifications(updated);
}

function getSavedVacancyStorageKey(email?: string): string {
  const clean = email?.trim().toLowerCase();
  return clean ? `${STORAGE_KEYS.SAVED_VACANCIES}_${clean}` : STORAGE_KEYS.SAVED_VACANCIES;
}

export function getSavedVacancyIds(email?: string): string[] {
  return readJson<string[]>(getSavedVacancyStorageKey(email), []);
}

export function toggleSavedVacancy(
  vacancyId: string,
  email?: string
): { savedIds: string[]; isSaved: boolean } {
  const current = getSavedVacancyIds(email);
  const exists = current.includes(vacancyId);
  const next = exists ? current.filter((id) => id !== vacancyId) : [vacancyId, ...current];
  writeJson(getSavedVacancyStorageKey(email), next);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(SAVED_VACANCIES_UPDATED_EVENT));
  }
  syncSavedVacancyDeadlineNotifications(email);
  return { savedIds: next, isSaved: !exists };
}

/**
 * Returns calendar days remaining until closingDate (0 = closes today, < 0 = closed),
 * evaluated at local midnight so time-of-day never shifts the day count.
 */
export function getDaysUntilClosing(closingDate: string, now: Date = new Date()): number | null {
  if (!closingDate) return null;
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(closingDate.trim());
  const target = isoMatch
    ? new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]))
    : new Date(closingDate);
  if (Number.isNaN(target.getTime())) return null;

  const targetMidnight = new Date(target.getFullYear(), target.getMonth(), target.getDate());
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((targetMidnight.getTime() - todayMidnight.getTime()) / 86_400_000);
}

/**
 * Option A deadline reminders (5 -> 4 -> 3 -> 2 -> 1 -> Closes Today):
 * Maintains at most one notification per saved & unapplied vacancy, updating in-place
 * as the remaining day count drops and removing it once applied, unsaved, or closed.
 */
export function syncSavedVacancyDeadlineNotifications(email?: string): void {
  const cleanEmail = email?.trim().toLowerCase();
  if (!cleanEmail) return;

  const savedIds = getSavedVacancyIds(cleanEmail);
  const appliedIds = new Set(getApplicantApplications(cleanEmail).map((app) => app.vacancyId));
  const vacanciesById = new Map(getHrVacancies().map((v) => [v.id, v]));
  const prefs = getNotificationPreferences(cleanEmail);
  const allowDeadlineAlerts = isCategoryEnabled('Deadline', prefs);
  const dismissed = readJson<Record<string, string>>(STORAGE_KEYS.DISMISSED_DEADLINE_NOTIFS, {});
  const prefix = `notif-deadline-${cleanEmail}-`;

  const desiredById = new Map<string, { vacancy: JobVacancy; title: string; statusTag: string }>();
  if (allowDeadlineAlerts) {
    for (const vacId of savedIds) {
      if (appliedIds.has(vacId)) continue;
      const vacancy = vacanciesById.get(vacId);
      if (!vacancy || vacancy.status !== 'PUBLISHED') continue;
      const daysLeft = getDaysUntilClosing(vacancy.closingDate);
      if (daysLeft === null || daysLeft < 0 || daysLeft > 5) continue;

      const notifId = `${prefix}${vacancy.id}`;
      const statusTag =
        daysLeft === 0
          ? 'Closes Today • Final Reminder'
          : daysLeft === 1
            ? '1 Day Left • Urgent'
            : `${daysLeft} Days Left • Closing Soon`;
      const title =
        daysLeft === 0
          ? `Deadline Today: ${vacancy.title} (${vacancy.jobCode}) closes today!`
          : daysLeft === 1
            ? `Closing Tomorrow (1 day left): ${vacancy.title} (${vacancy.jobCode})`
            : `Closing in ${daysLeft} days: ${vacancy.title} (${vacancy.jobCode})`;

      if (dismissed[notifId] === statusTag) continue;
      desiredById.set(notifId, { vacancy, title, statusTag });
    }
  }

  const current = getAllNotifications();
  let changed = false;
  const retained: PortalNotification[] = [];
  const keptIds = new Set<string>();

  for (const item of current) {
    if (!item.id.startsWith(prefix)) {
      retained.push(item);
      continue;
    }
    const desired = desiredById.get(item.id);
    if (!desired) {
      changed = true;
      continue;
    }
    if (item.statusTag === desired.statusTag && item.title === desired.title) {
      retained.push(item);
      keptIds.add(item.id);
    } else {
      changed = true;
    }
  }

  const nowLabel = new Date().toLocaleString('en-US', {
    month: 'numeric',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  const toPrepend: PortalNotification[] = [];
  for (const [notifId, desired] of desiredById.entries()) {
    if (keptIds.has(notifId)) continue;
    changed = true;
    toPrepend.push({
      id: notifId,
      targetRole: 'APPLICANT',
      targetEmail: cleanEmail,
      title: desired.title,
      category: 'Deadline',
      statusTag: desired.statusTag,
      actionRequired: true,
      actionPath: `/applicant/vacancies?vacancyId=${encodeURIComponent(desired.vacancy.id)}`,
      timestamp: nowLabel,
      isRead: false,
    });
  }

  if (changed) {
    saveAllNotifications([...toPrepend, ...retained]);
  }
}

export type SupportCategory =
  | 'VACANCY_CLARIFICATION'
  | 'DOCUMENT_ISSUE'
  | 'APPLICATION_STATUS'
  | 'NIC_CORRECTION'
  | 'TECHNICAL_ISSUE';

export type SupportTicketStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';

export interface SupportTicket {
  id: string;
  ticketNo: string;
  applicantName: string;
  applicantEmail: string;
  category: SupportCategory;
  assignedRole: 'HR' | 'ADMIN';
  referenceNo?: string;
  subject: string;
  message: string;
  status: SupportTicketStatus;
  staffReply?: string;
  respondedBy?: string;
  respondedRole?: 'HR' | 'ADMIN';
  createdAt: string;
  updatedAt: string;
}

export const SUPPORT_CATEGORY_META: Record<
  SupportCategory,
  {
    label: string;
    description: string;
    assignedRole: 'HR' | 'ADMIN';
    teamLabel: string;
  }
> = {
  VACANCY_CLARIFICATION: {
    label: 'Vacancy & Eligibility Clarification',
    description: 'Questions on scheme of recruitment qualifications, closing dates, or duties.',
    assignedRole: 'HR',
    teamLabel: 'HR Recruitment Team',
  },
  DOCUMENT_ISSUE: {
    label: 'Document Upload & Certification Issue',
    description: 'Help with PDF certificates, JP endorsements, or document re-submission.',
    assignedRole: 'HR',
    teamLabel: 'HR Recruitment Team',
  },
  APPLICATION_STATUS: {
    label: 'Application Status & Call Letter Inquiry',
    description: 'Queries regarding shortlisting progress, written exams, or interviews.',
    assignedRole: 'HR',
    teamLabel: 'HR Recruitment Team',
  },
  NIC_CORRECTION: {
    label: 'NIC / Account Details Correction',
    description: 'Update locked NIC number, registered name, or candidate account identity.',
    assignedRole: 'ADMIN',
    teamLabel: 'System Admin Team',
  },
  TECHNICAL_ISSUE: {
    label: 'Login / Portal Technical Issue',
    description: 'Report account access issues, password resets, or portal errors.',
    assignedRole: 'ADMIN',
    teamLabel: 'System Admin Team',
  },
};

const DEFAULT_SUPPORT_TICKETS: SupportTicket[] = [
  {
    id: 'sup-101',
    ticketNo: 'SUP-2026-101',
    applicantName: 'Chamalka Ekanayaka',
    applicantEmail: 'applicant@edl.lk',
    category: 'DOCUMENT_ISSUE',
    assignedRole: 'HR',
    referenceNo: 'EDL-2026-CE12',
    subject: 'JP-certified Degree Certificate upload size & clarity check',
    message:
      'I uploaded the front page of my B.Sc. Engineering certificate, however the JP seal is on the reverse side. Should I merge both pages into a single PDF before re-submitting?',
    status: 'RESOLVED',
    staffReply:
      'Yes, please combine both the front certificate and the JP-endorsed reverse page into one clear PDF file (under 5 MB) and upload it via the Re-upload Documents modal in My Applications.',
    respondedBy: 'Nadeesha Perera (HR Panel)',
    respondedRole: 'HR',
    createdAt: '11/24/2026, 10:15 AM',
    updatedAt: '11/24/2026, 2:40 PM',
  },
  {
    id: 'sup-102',
    ticketNo: 'SUP-2026-102',
    applicantName: 'Chamalka Ekanayaka',
    applicantEmail: 'applicant@edl.lk',
    category: 'NIC_CORRECTION',
    assignedRole: 'ADMIN',
    subject: 'Update registered NIC format from old 9-digit to 12-digit smart NIC',
    message:
      'My account currently displays my old NIC format. I recently obtained my 12-digit NIC (199724501892) and would like the system record updated so it matches my submitted certificates.',
    status: 'OPEN',
    createdAt: '11/26/2026, 9:05 AM',
    updatedAt: '11/26/2026, 9:05 AM',
  },
];

export function getAssignedRoleForCategory(category: SupportCategory): 'HR' | 'ADMIN' {
  return SUPPORT_CATEGORY_META[category].assignedRole;
}

function getAllSupportTickets(): SupportTicket[] {
  return readJson<SupportTicket[]>(STORAGE_KEYS.SUPPORT_TICKETS, DEFAULT_SUPPORT_TICKETS);
}

function saveAllSupportTickets(tickets: SupportTicket[]): void {
  writeJson(STORAGE_KEYS.SUPPORT_TICKETS, tickets);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(SUPPORT_TICKETS_UPDATED_EVENT));
  }
}

export function getSupportTickets(filter?: {
  applicantEmail?: string;
  assignedRole?: 'HR' | 'ADMIN';
}): SupportTicket[] {
  const all = getAllSupportTickets();
  if (!filter) return all;
  const cleanEmail = filter.applicantEmail?.trim().toLowerCase();
  return all.filter((t) => {
    if (cleanEmail && t.applicantEmail.trim().toLowerCase() !== cleanEmail) return false;
    if (filter.assignedRole && t.assignedRole !== filter.assignedRole) return false;
    return true;
  });
}

export function createSupportTicket(input: {
  applicantName: string;
  applicantEmail: string;
  category: SupportCategory;
  referenceNo?: string;
  subject: string;
  message: string;
}): SupportTicket {
  const existing = getAllSupportTickets();
  const nextSeq = 101 + existing.length;
  const ticketNo = `SUP-2026-${nextSeq}`;
  const assignedRole = getAssignedRoleForCategory(input.category);
  const nowLabel = new Date().toLocaleString('en-US', {
    month: 'numeric',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  const ticket: SupportTicket = {
    id: `sup-${Date.now()}`,
    ticketNo,
    applicantName: input.applicantName,
    applicantEmail: input.applicantEmail,
    category: input.category,
    assignedRole,
    referenceNo: input.referenceNo?.trim() || undefined,
    subject: input.subject.trim(),
    message: input.message.trim(),
    status: 'OPEN',
    createdAt: nowLabel,
    updatedAt: nowLabel,
  };

  saveAllSupportTickets([ticket, ...existing]);

  const targetPath =
    assignedRole === 'HR'
      ? `/hr/support?ticketId=${encodeURIComponent(ticket.id)}`
      : `/admin/support?ticketId=${encodeURIComponent(ticket.id)}`;

  pushNotification({
    targetRole: assignedRole,
    title: `New Support Inquiry ${ticketNo}: ${ticket.subject}`,
    category: 'Support',
    statusTag: `${SUPPORT_CATEGORY_META[input.category].label} • Open`,
    actionRequired: true,
    actionPath: targetPath,
  });

  appendAuditLog({
    actorName: input.applicantName,
    actorRole: 'APPLICANT',
    action: 'Submitted Support Inquiry',
    target: `${ticketNo} -> ${assignedRole}`,
    category: assignedRole === 'ADMIN' ? 'SYSTEM' : 'RECRUITMENT',
    severity: 'INFO',
    details: `${SUPPORT_CATEGORY_META[input.category].label}: ${ticket.subject}`,
  });

  return ticket;
}

export function respondToSupportTicket(input: {
  ticketId: string;
  status: SupportTicketStatus;
  staffReply: string;
  respondedBy: string;
  respondedRole: 'HR' | 'ADMIN';
}): SupportTicket[] {
  const nowLabel = new Date().toLocaleString('en-US', {
    month: 'numeric',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  let updatedTicket: SupportTicket | null = null;
  const next = getAllSupportTickets().map((t) => {
    if (t.id !== input.ticketId) return t;
    updatedTicket = {
      ...t,
      status: input.status,
      staffReply: input.staffReply.trim() || t.staffReply,
      respondedBy: input.respondedBy,
      respondedRole: input.respondedRole,
      updatedAt: nowLabel,
    };
    return updatedTicket;
  });

  saveAllSupportTickets(next);

  if (updatedTicket) {
    const resolvedTicket = updatedTicket as SupportTicket;
    const statusLabel =
      input.status === 'RESOLVED'
        ? 'Resolved'
        : input.status === 'IN_PROGRESS'
          ? 'In Progress'
          : 'Updated';

    pushNotification({
      targetRole: 'APPLICANT',
      targetEmail: resolvedTicket.applicantEmail,
      title: `Helpdesk Response (${resolvedTicket.ticketNo}): ${resolvedTicket.subject}`,
      category: 'Support',
      statusTag: `${statusLabel} by ${input.respondedRole}`,
      actionRequired: input.status !== 'RESOLVED',
      actionPath: `/applicant/support?ticketId=${encodeURIComponent(resolvedTicket.id)}`,
    });

    appendAuditLog({
      actorName: input.respondedBy,
      actorRole: input.respondedRole,
      action: `Support Ticket ${statusLabel}`,
      target: `${resolvedTicket.ticketNo} (${resolvedTicket.applicantEmail})`,
      category: input.respondedRole === 'ADMIN' ? 'SYSTEM' : 'RECRUITMENT',
      severity: 'INFO',
      details: input.staffReply.trim() || `Updated status to ${input.status}.`,
    });
  }

  return next;
}
