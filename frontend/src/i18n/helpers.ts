import type { ApplicationStatus, JobVacancy, UserRole } from '../types';
import type { SupportCategory, SupportTicketStatus } from '../utils/portalStorage';

export type TranslateFn = (
  key: string,
  optionsOrFallback?: Record<string, unknown> | string,
  fallback?: string
) => string;

const APPLICATION_STATUS_KEYS: Record<ApplicationStatus, string> = {
  Submitted: 'common.statuses.submitted',
  'Under HR Review': 'common.statuses.underHrReview',
  'Requires Further Information': 'common.statuses.requiresFurtherInfo',
  Eligible: 'common.statuses.eligible',
  Ineligible: 'common.statuses.ineligible',
  Shortlisted: 'common.statuses.shortlisted',
  'Forwarded to Director Board': 'common.statuses.forwardedToBoard',
  Approved: 'common.statuses.approved',
  Rejected: 'common.statuses.rejected',
};

const VACANCY_STATUS_KEYS: Record<JobVacancy['status'], string> = {
  DRAFT: 'common.vacancyStatus.draft',
  PUBLISHED: 'common.vacancyStatus.published',
  CLOSED: 'common.vacancyStatus.closed',
};

const EMPLOYMENT_TYPE_KEYS: Record<JobVacancy['employmentType'], string> = {
  'Full-time': 'common.employmentType.fullTime',
  Contract: 'common.employmentType.contract',
  Permanent: 'common.employmentType.permanent',
};

const ROLE_LABEL_KEYS: Record<UserRole, string> = {
  APPLICANT: 'common.roles.applicant',
  HR: 'common.roles.hr',
  DIRECTOR: 'common.roles.director',
  ADMIN: 'common.roles.admin',
};

const SUPPORT_STATUS_KEYS: Record<SupportTicketStatus, string> = {
  OPEN: 'support.status.open',
  IN_PROGRESS: 'support.status.inProgress',
  RESOLVED: 'support.status.resolved',
};

const SUPPORT_CATEGORY_KEYS: Record<SupportCategory, string> = {
  VACANCY_CLARIFICATION: 'support.categories.VACANCY_CLARIFICATION.label',
  DOCUMENT_ISSUE: 'support.categories.DOCUMENT_ISSUE.label',
  APPLICATION_STATUS: 'support.categories.APPLICATION_STATUS.label',
  NIC_CORRECTION: 'support.categories.NIC_CORRECTION.label',
  TECHNICAL_ISSUE: 'support.categories.TECHNICAL_ISSUE.label',
};

export function translateApplicationStatus(
  t: TranslateFn,
  status: ApplicationStatus | string
): string {
  const key = APPLICATION_STATUS_KEYS[status as ApplicationStatus];
  return key ? t(key, status) : status;
}

export function translateVacancyStatus(
  t: TranslateFn,
  status: JobVacancy['status'] | string
): string {
  const key = VACANCY_STATUS_KEYS[status as JobVacancy['status']];
  return key ? t(key, status) : status;
}

export function translateEmploymentType(
  t: TranslateFn,
  employmentType: JobVacancy['employmentType'] | string
): string {
  const key = EMPLOYMENT_TYPE_KEYS[employmentType as JobVacancy['employmentType']];
  return key ? t(key, employmentType) : employmentType;
}

export function translateRoleLabel(t: TranslateFn, role?: UserRole | string): string {
  if (!role) return '';
  const key = ROLE_LABEL_KEYS[role as UserRole];
  return key ? t(key, role) : role;
}

export function translateUserStatus(
  t: TranslateFn,
  status: 'Active' | 'Suspended' | 'Inactive' | string
): string {
  if (status === 'Active') return t('common.active', 'Active');
  if (status === 'Suspended') return t('common.suspended', 'Suspended');
  if (status === 'Inactive') return t('common.inactive', 'Inactive');
  return status;
}

export const translateDivisionStatus = translateUserStatus;

export function translateSeverity(
  t: TranslateFn,
  severity: 'INFO' | 'WARNING' | 'CRITICAL' | string
): string {
  if (severity === 'INFO') return t('common.severity.info', 'Info');
  if (severity === 'WARNING') return t('common.severity.warning', 'Warning');
  if (severity === 'CRITICAL') return t('common.severity.critical', 'Critical');
  return severity;
}

export function translateSupportStatus(t: TranslateFn, status: SupportTicketStatus): string {
  return t(SUPPORT_STATUS_KEYS[status] || status, status);
}

export function translateSupportCategory(t: TranslateFn, category: SupportCategory): string {
  return t(SUPPORT_CATEGORY_KEYS[category] || category, category);
}

export function translateSupportTeam(t: TranslateFn, assignedRole: 'HR' | 'ADMIN'): string {
  return assignedRole === 'HR'
    ? t('support.teams.hr', 'HR Recruitment Team')
    : t('support.teams.admin', 'System Admin Team');
}

export function translateBreadcrumbSegment(t: TranslateFn, segment: string): string {
  const normalized = segment.toLowerCase();
  const map: Record<string, string> = {
    portal: 'nav.breadcrumbs.portal',
    overview: 'nav.breadcrumbs.overview',
    applicant: 'nav.breadcrumbs.applicant',
    hr: 'nav.breadcrumbs.hr',
    director: 'nav.breadcrumbs.director',
    admin: 'nav.breadcrumbs.admin',
    dashboard: 'nav.dashboard',
    vacancies: 'nav.exploreVacancies',
    applications: 'nav.myApplications',
    profile: 'nav.myProfile',
    support: 'nav.supportHelpdesk',
    shortlist: 'nav.shortlistingBoard',
    shortlisted: 'nav.shortlistedApps',
    approvals: 'nav.approvalsRemarks',
    users: 'nav.userManagement',
    departments: 'nav.departmentSettings',
    calendar: 'nav.calendar',
  };
  const key = map[normalized];
  if (key) return t(key);
  return segment.charAt(0).toUpperCase() + segment.slice(1);
}
