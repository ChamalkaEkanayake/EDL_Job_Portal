import {
  DEFAULT_PORTAL_SETTINGS,
  DEFAULT_NOTIFICATION_TEMPLATES,
  type SystemUser,
  type DepartmentItem,
  type AuditLogEntry,
  type PortalSettings,
  type NotificationTemplate,
  type ApplicantApplication,
  type CandidateProfile,
  type EducationEntry,
  type VaultDocument,
} from '../data/mockRecruitmentData';
import type { JobVacancy, HrApplication, UserRole } from '../types';
import { apiClient, JWT_TOKEN_STORAGE_KEY } from './apiClient';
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

export const PORTAL_DATA_SYNCED_EVENT = 'edl-portal-data-synced';
export const NOTIFICATIONS_UPDATED_EVENT = 'edl-notifications-updated';
export const SAVED_VACANCIES_UPDATED_EVENT = 'edl-saved-vacancies-updated';
export const SUPPORT_TICKETS_UPDATED_EVENT = 'edl-support-tickets-updated';

export const STORAGE_KEYS = {
  NOTIFICATION_PREFERENCES: 'edl_notification_preferences',
  DISMISSED_DEADLINE_NOTIFS: 'edl_dismissed_deadline_notifs',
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

interface BackendTemplateDto {
  id: string;
  eventKey: NotificationTemplate['eventKey'];
  title: string;
  triggerStatus: string;
  emailEnabled: boolean;
  smsEnabled: boolean;
  portalEnabled: boolean;
  subject: string;
  body: string;
  footerDisclaimer: string;
  lastUpdated: string;
}

interface BackendProfileDto {
  fullName: string;
  nic: string;
  dob: string;
  gender: CandidateProfile['gender'];
  email: string;
  phone: string;
  address: string;
  district: string;
  province: string;
  latitude?: number | null;
  longitude?: number | null;
  bio: string;
  education: CandidateProfile['education'];
  experience: CandidateProfile['experience'];
  documents: Array<{
    id: string;
    slotKey?: string;
    label: string;
    required: boolean;
    fileName?: string | null;
    fileSize?: string | null;
    uploadedDate?: string | null;
    hasFile?: boolean;
  }>;
}

interface BackendBootstrapResponse {
  vacancies: JobVacancy[];
  hrApplications: HrApplication[];
  applicantApplications: ApplicantApplication[];
  savedVacancyIds: string[];
  systemUsers: SystemUser[];
  departments: Array<{
    id: string;
    code: string;
    name: string;
    headOfDivision: string;
    assignedHrCoordinator?: string;
    location: string;
    status: 'Active' | 'Inactive';
  }>;
  portalSettings: PortalSettings;
  notificationTemplates: BackendTemplateDto[];
  notifications: PortalNotification[];
  auditLogs: AuditLogEntry[];
  supportTickets: SupportTicket[];
  profile: BackendProfileDto | null;
}

interface PortalStoreState {
  hydrated: boolean;
  vacancies: JobVacancy[];
  hrApplications: HrApplication[];
  applicantApplications: ApplicantApplication[];
  savedVacancyIds: string[];
  systemUsers: SystemUser[];
  departments: DepartmentItem[];
  portalSettings: PortalSettings;
  notificationTemplates: NotificationTemplate[];
  notifications: PortalNotification[];
  auditLogs: AuditLogEntry[];
  supportTickets: SupportTicket[];
  profile: CandidateProfile | null;
}

const VAULT_DOC_DESCRIPTIONS: Record<string, string> = {
  CV: 'Updated professional resume in PDF format (Max 5 MB)',
  NIC: 'Both sides scanned clearly into one PDF',
  DEGREE: 'University degree transcript and certificate with JP attestation',
  EXPERIENCE: 'Employment verification letters from previous employers',
  BIRTH: 'Certified copy of Birth Certificate',
};

const initialState = (): PortalStoreState => ({
  hydrated: false,
  vacancies: [],
  hrApplications: [],
  applicantApplications: [],
  savedVacancyIds: [],
  systemUsers: [],
  departments: [],
  portalSettings: DEFAULT_PORTAL_SETTINGS,
  notificationTemplates: [],
  notifications: [],
  auditLogs: [],
  supportTickets: [],
  profile: null,
});

let portalState: PortalStoreState = initialState();
let activeHydrationPromise: Promise<void> | null = null;

function emit(eventName: string): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(eventName));
  }
}

function emitAll(): void {
  emit(PORTAL_DATA_SYNCED_EVENT);
  emit(NOTIFICATIONS_UPDATED_EVENT);
  emit(SAVED_VACANCIES_UPDATED_EVENT);
  emit(SUPPORT_TICKETS_UPDATED_EVENT);
}

function readLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocalJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

function mapProfileFromBackend(dto: BackendProfileDto | null): CandidateProfile | null {
  if (!dto) return null;
  const docs: VaultDocument[] = (dto.documents || []).map((d) => ({
    id: d.id,
    slotKey: d.slotKey,
    label: d.label,
    description:
      (d.slotKey && VAULT_DOC_DESCRIPTIONS[d.slotKey]) ||
      'Certified PDF supporting document',
    required: d.required,
    fileName: d.fileName || undefined,
    fileSize: d.fileSize || undefined,
    uploadedDate: d.uploadedDate || undefined,
    hasFile: Boolean(d.hasFile),
  }));

  return {
    fullName: dto.fullName || '',
    nic: dto.nic || '',
    dob: dto.dob || '',
    gender:
      dto.gender === 'Male' || dto.gender === 'Female'
        ? dto.gender
        : 'Prefer not to say',
    email: dto.email || '',
    phone: dto.phone || '',
    address: dto.address || '',
    district: dto.district || '',
    province: dto.province || 'Western Province',
    latitude: typeof dto.latitude === 'number' ? dto.latitude : undefined,
    longitude: typeof dto.longitude === 'number' ? dto.longitude : undefined,
    bio: dto.bio || '',
    education: dto.education || [],
    experience: dto.experience || [],
    documents: docs,
  };
}

function mapTemplateFromBackend(dto: BackendTemplateDto): NotificationTemplate {
  return {
    id: dto.id,
    eventKey: dto.eventKey,
    title: dto.title,
    triggerStatus: dto.triggerStatus,
    channels: {
      email: dto.emailEnabled,
      sms: dto.smsEnabled,
      portalAlert: dto.portalEnabled,
    },
    subject: dto.subject,
    body: dto.body,
    footerDisclaimer: dto.footerDisclaimer,
    lastUpdated: dto.lastUpdated,
  };
}

function computeDeptCounts(
  rawDepts: BackendBootstrapResponse['departments'],
  vacancies: JobVacancy[]
): DepartmentItem[] {
  return rawDepts.map((dept) => ({
    ...dept,
    openVacancies: vacancies.filter(
      (v) => v.status === 'PUBLISHED' && v.department === dept.name
    ).length,
  }));
}

export function resetPortalCache(): void {
  portalState = initialState();
  activeHydrationPromise = null;
  emitAll();
}

export function isPortalHydrated(): boolean {
  return portalState.hydrated;
}

export async function fetchPublicPortalSettings(): Promise<PortalSettings> {
  try {
    const res = await apiClient.get<PortalSettings>('/api/portal/settings');
    portalState = { ...portalState, portalSettings: res.data };
    emit(PORTAL_DATA_SYNCED_EVENT);
    return res.data;
  } catch {
    return portalState.portalSettings;
  }
}

export async function hydratePortalFromBackend(force = false): Promise<void> {
  const token = localStorage.getItem(JWT_TOKEN_STORAGE_KEY);
  if (!token) return;

  if (portalState.hydrated && !force) return;
  if (activeHydrationPromise && !force) {
    return activeHydrationPromise;
  }

  activeHydrationPromise = apiClient
    .get<BackendBootstrapResponse>('/api/portal/bootstrap')
    .then((res) => {
      const data = res.data;
      const vacancies = data.vacancies || [];
      portalState = {
        hydrated: true,
        vacancies,
        hrApplications: data.hrApplications || [],
        applicantApplications: data.applicantApplications || [],
        savedVacancyIds: data.savedVacancyIds || [],
        systemUsers: data.systemUsers || [],
        departments: computeDeptCounts(data.departments || [], vacancies),
        portalSettings: data.portalSettings || DEFAULT_PORTAL_SETTINGS,
        notificationTemplates: (data.notificationTemplates || []).map(mapTemplateFromBackend),
        notifications: data.notifications || [],
        auditLogs: data.auditLogs || [],
        supportTickets: data.supportTickets || [],
        profile: mapProfileFromBackend(data.profile),
      };
      emitAll();
    })
    .finally(() => {
      activeHydrationPromise = null;
    });

  return activeHydrationPromise;
}

// ==========================================
// NOTIFICATION PREFERENCES (PER-USER LOCAL)
// ==========================================

function getPrefStorageKey(email?: string): string {
  const clean = email?.trim().toLowerCase();
  return clean
    ? `${STORAGE_KEYS.NOTIFICATION_PREFERENCES}_${clean}`
    : STORAGE_KEYS.NOTIFICATION_PREFERENCES;
}

export function getNotificationPreferences(email?: string): NotificationPreferences {
  return {
    ...DEFAULT_NOTIFICATION_PREFS,
    ...readLocalJson<Partial<NotificationPreferences>>(
      getPrefStorageKey(email),
      DEFAULT_NOTIFICATION_PREFS
    ),
  };
}

export function saveNotificationPreferences(
  prefs: NotificationPreferences,
  email?: string
): void {
  writeLocalJson(getPrefStorageKey(email), prefs);
  emit(NOTIFICATIONS_UPDATED_EVENT);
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

// ==========================================
// CANDIDATE PROFILE (POSTGRESQL SYNC)
// ==========================================

export function getCachedCandidateProfile(fallback?: {
  name?: string;
  email?: string;
}): CandidateProfile {
  if (portalState.profile) return portalState.profile;
  return {
    fullName: fallback?.name || '',
    nic: '',
    dob: '',
    gender: 'Prefer not to say',
    email: fallback?.email || '',
    phone: '',
    address: '',
    district: '',
    province: 'Western Province',
    bio: '',
    education: [],
    experience: [],
    documents: [
      { id: 'doc-cv', slotKey: 'CV', label: 'Curriculum Vitae (CV / Resume)', description: VAULT_DOC_DESCRIPTIONS.CV, required: true },
      { id: 'doc-nic', slotKey: 'NIC', label: 'National Identity Card (NIC Copy)', description: VAULT_DOC_DESCRIPTIONS.NIC, required: true },
      { id: 'doc-degree', slotKey: 'DEGREE', label: 'Degree / Academic Certificate (JP Certified)', description: VAULT_DOC_DESCRIPTIONS.DEGREE, required: true },
      { id: 'doc-exp', slotKey: 'EXPERIENCE', label: 'Service / Experience Letters', description: VAULT_DOC_DESCRIPTIONS.EXPERIENCE, required: false },
      { id: 'doc-birth', slotKey: 'BIRTH', label: 'Birth Certificate', description: VAULT_DOC_DESCRIPTIONS.BIRTH, required: false },
    ],
  };
}

export async function fetchCandidateProfile(): Promise<CandidateProfile | null> {
  const res = await apiClient.get<BackendProfileDto>('/api/profile');
  const mapped = mapProfileFromBackend(res.data);
  portalState = { ...portalState, profile: mapped };
  emit(PORTAL_DATA_SYNCED_EVENT);
  return mapped;
}

export async function saveCandidateProfileToBackend(
  nextProfile: CandidateProfile
): Promise<CandidateProfile> {
  portalState = { ...portalState, profile: nextProfile };
  emit(PORTAL_DATA_SYNCED_EVENT);
  const res = await apiClient.put<BackendProfileDto>('/api/profile', {
    ...nextProfile,
    documents: nextProfile.documents.map((d) => ({
      id: d.id,
      slotKey: d.slotKey || d.id.toUpperCase(),
      label: d.label,
      required: d.required,
      fileName: d.fileName || null,
      fileSize: d.fileSize || null,
      uploadedDate: d.uploadedDate || null,
    })),
  });
  const saved = mapProfileFromBackend(res.data) || nextProfile;
  portalState = { ...portalState, profile: saved };
  emit(PORTAL_DATA_SYNCED_EVENT);
  return saved;
}

export async function changePasswordOnBackend(
  currentPassword: string,
  newPassword: string
): Promise<void> {
  await apiClient.post('/api/profile/change-password', { currentPassword, newPassword });
}

export interface CvParseResult {
  fileName: string;
  pageCount: number;
  extractedCharacters: number;
  qualifications: EducationEntry[];
  message: string;
}

export async function parseCvFromBackend(file: File): Promise<CvParseResult> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await apiClient.post<CvParseResult>('/api/profile/parse-cv', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
}

async function compressAvatarFile(file: File): Promise<File> {
  if (typeof document === 'undefined') return file;
  try {
    const imgUrl = URL.createObjectURL(file);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = imgUrl;
    });
    URL.revokeObjectURL(imgUrl);

    const maxSize = 400;
    const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.drawImage(img, 0, 0, width, height);

    const mime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, mime, 0.85)
    );
    if (!blob) return file;
    return new File([blob], file.name, { type: mime });
  } catch {
    return file;
  }
}

export async function uploadAvatarToBackend(file: File): Promise<string> {
  const optimized = await compressAvatarFile(file);
  const formData = new FormData();
  formData.append('file', optimized);
  const res = await apiClient.post<{ avatarUrl: string }>('/api/profile/avatar', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data.avatarUrl;
}

export async function removeAvatarFromBackend(): Promise<void> {
  await apiClient.delete('/api/profile/avatar');
}

export interface DeleteAccountResult {
  message: string;
  deletedApplications: number;
  deletedSavedVacancies: number;
  deletedSupportTickets: number;
  deletedNotifications: number;
}

export async function deleteAccountFromBackend(email?: string): Promise<DeleteAccountResult> {
  const res = await apiClient.delete<DeleteAccountResult>('/api/profile/account');

  // Clear per-user browser preferences and push registration cache
  try {
    const clean = email?.trim().toLowerCase();
    if (clean) {
      localStorage.removeItem(`${STORAGE_KEYS.NOTIFICATION_PREFERENCES}_${clean}`);
      localStorage.removeItem(`${STORAGE_KEYS.DISMISSED_DEADLINE_NOTIFS}_${clean}`);
    }
    localStorage.removeItem('edl_fcm_browser_token');
    localStorage.removeItem('edl_fcm_browser_email');
    localStorage.removeItem('edl_fcm_disabled');
    localStorage.removeItem('edl_default_landing_APPLICANT');
    localStorage.removeItem('ceb_default_landing_APPLICANT');
  } catch {
    // Ignore storage cleanup errors
  }

  return res.data;
}

// ==========================================
// USERS, DEPARTMENTS, SETTINGS, TEMPLATES, AUDIT
// ==========================================

export function getSystemUsers(): SystemUser[] {
  return portalState.systemUsers;
}

export function saveSystemUsers(nextUsers: SystemUser[]): void {
  const prevById = new Map(portalState.systemUsers.map((u) => [u.id, u]));
  portalState = { ...portalState, systemUsers: nextUsers };
  emit(PORTAL_DATA_SYNCED_EVENT);

  for (const user of nextUsers) {
    const prev = prevById.get(user.id);
    if (!prev) {
      void apiClient
        .post<SystemUser>('/api/admin/users', {
          name: user.name,
          email: user.email,
          role: user.role,
          department: user.department,
          status: user.status,
          password: 'password123',
        })
        .then((res) => {
          portalState = {
            ...portalState,
            systemUsers: portalState.systemUsers.map((u) =>
              u.email.toLowerCase() === res.data.email.toLowerCase() ? res.data : u
            ),
          };
          emit(PORTAL_DATA_SYNCED_EVENT);
        })
        .catch(() => {});
    } else if (JSON.stringify(prev) !== JSON.stringify(user)) {
      void apiClient
        .put<SystemUser>(`/api/admin/users/${user.id}`, {
          name: user.name,
          role: user.role,
          department: user.department,
          status: user.status,
        })
        .catch(() => {});
    }
  }
}

export function getDepartments(): DepartmentItem[] {
  return portalState.departments;
}

export function saveDepartments(nextDepartments: DepartmentItem[]): void {
  const prevById = new Map(portalState.departments.map((d) => [d.id, d]));
  const nextIds = new Set(nextDepartments.map((d) => d.id));
  portalState = { ...portalState, departments: nextDepartments };
  emit(PORTAL_DATA_SYNCED_EVENT);

  for (const prev of portalState.departments) {
    void prev;
  }
  prevById.forEach((prevDept, id) => {
    if (!nextIds.has(id) && /^\d+$/.test(id)) {
      void apiClient.delete(`/api/admin/departments/${id}`).catch(() => {});
    }
    void prevDept;
  });

  for (const dept of nextDepartments) {
    const prev = prevById.get(dept.id);
    if (!prev) {
      void apiClient
        .post<DepartmentItem>('/api/admin/departments', dept)
        .then((res) => {
          portalState = {
            ...portalState,
            departments: portalState.departments.map((d) =>
              d.code === res.data.code ? { ...res.data, openVacancies: d.openVacancies } : d
            ),
          };
          emit(PORTAL_DATA_SYNCED_EVENT);
        })
        .catch(() => {});
    } else if (JSON.stringify(prev) !== JSON.stringify(dept) && /^\d+$/.test(dept.id)) {
      void apiClient.put(`/api/admin/departments/${dept.id}`, dept).catch(() => {});
    }
  }
}

export function getPortalSettings(): PortalSettings {
  return portalState.portalSettings;
}

export function syncMaintenanceModeCache(maintenanceMode: boolean): void {
  if (portalState.portalSettings.maintenanceMode === maintenanceMode) {
    return;
  }
  portalState = {
    ...portalState,
    portalSettings: {
      ...portalState.portalSettings,
      maintenanceMode,
    },
  };
  emit(PORTAL_DATA_SYNCED_EVENT);
}

export function savePortalSettings(settings: PortalSettings): void {
  portalState = { ...portalState, portalSettings: settings };
  emit(PORTAL_DATA_SYNCED_EVENT);
  void apiClient.put('/api/admin/settings', settings).catch(() => {});
}

export function getNotificationTemplates(): NotificationTemplate[] {
  return portalState.notificationTemplates.length > 0
    ? portalState.notificationTemplates
    : DEFAULT_NOTIFICATION_TEMPLATES;
}

export function saveNotificationTemplates(templates: NotificationTemplate[]): void {
  const prevById = new Map(portalState.notificationTemplates.map((t) => [t.id, t]));
  portalState = { ...portalState, notificationTemplates: templates };
  emit(PORTAL_DATA_SYNCED_EVENT);

  for (const tpl of templates) {
    const prev = prevById.get(tpl.id);
    if ((!prev || JSON.stringify(prev) !== JSON.stringify(tpl)) && /^\d+$/.test(tpl.id)) {
      void apiClient
        .put<BackendTemplateDto>(`/api/admin/templates/${tpl.id}`, {
          id: tpl.id,
          eventKey: tpl.eventKey,
          title: tpl.title,
          triggerStatus: tpl.triggerStatus,
          emailEnabled: tpl.channels.email,
          smsEnabled: tpl.channels.sms,
          portalEnabled: tpl.channels.portalAlert,
          subject: tpl.subject,
          body: tpl.body,
          footerDisclaimer: tpl.footerDisclaimer,
          lastUpdated: tpl.lastUpdated,
        })
        .catch(() => {});
    }
  }
}

export function getAuditLogs(): AuditLogEntry[] {
  return portalState.auditLogs;
}

export function appendAuditLog(
  entry: Omit<AuditLogEntry, 'id' | 'timestamp' | 'ipAddress'> & { ipAddress?: string }
): AuditLogEntry[] {
  const nextEntry: AuditLogEntry = {
    ...entry,
    id: `aud-${Date.now()}`,
    timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
    ipAddress: entry.ipAddress || '127.0.0.1',
  };
  portalState = { ...portalState, auditLogs: [nextEntry, ...portalState.auditLogs] };
  emit(PORTAL_DATA_SYNCED_EVENT);

  void apiClient
    .post<AuditLogEntry>('/api/admin/audit-logs', {
      actorName: entry.actorName,
      actorRole: entry.actorRole,
      action: entry.action,
      target: entry.target,
      category: entry.category,
      severity: entry.severity,
      details: entry.details,
    })
    .catch(() => {});

  return portalState.auditLogs;
}

// ==========================================
// VACANCIES & APPLICATIONS
// ==========================================

export function getHrVacancies(): JobVacancy[] {
  return portalState.vacancies;
}

export function saveHrVacancies(nextVacancies: JobVacancy[]): void {
  const prevById = new Map(portalState.vacancies.map((v) => [v.id, v]));
  portalState = { ...portalState, vacancies: nextVacancies };
  emit(PORTAL_DATA_SYNCED_EVENT);

  for (const vac of nextVacancies) {
    const prev = prevById.get(vac.id);
    if (!prev) {
      void apiClient
        .post<JobVacancy>('/api/vacancies', vac)
        .then((res) => {
          portalState = {
            ...portalState,
            vacancies: portalState.vacancies.map((v) =>
              v.jobCode === res.data.jobCode ? res.data : v
            ),
          };
          emit(PORTAL_DATA_SYNCED_EVENT);
        })
        .catch(() => {});
    } else if (JSON.stringify(prev) !== JSON.stringify(vac) && /^\d+$/.test(vac.id)) {
      void apiClient.put(`/api/vacancies/${vac.id}`, vac).catch(() => {});
    }
  }
}

export function getHrApplications(): HrApplication[] {
  return portalState.hrApplications;
}

export function saveHrApplications(nextApps: HrApplication[]): void {
  const prevById = new Map(portalState.hrApplications.map((a) => [a.id, a]));
  portalState = { ...portalState, hrApplications: nextApps };
  emit(PORTAL_DATA_SYNCED_EVENT);

  for (const app of nextApps) {
    const prev = prevById.get(app.id);
    if (prev && JSON.stringify(prev) !== JSON.stringify(app) && /^\d+$/.test(app.id)) {
      void apiClient
        .put<HrApplication>(`/api/applications/${app.id}`, {
          status: app.status,
          statusRemark: app.statusRemark,
          ineligibleReason: app.ineligibleReason,
          requestedDocLabel: app.requestedDocLabel,
          requestedInfoNote: app.requestedInfoNote,
          meritRank: app.meritRank,
          hrRemarks: app.hrRemarks,
          boardRemarks: app.boardRemarks,
          callLetter: app.callLetter,
          documents: app.documents,
        })
        .catch(() => {});
    }
  }
}

export function getApplicantApplications(candidateEmail?: string): ApplicantApplication[] {
  if (!candidateEmail) return portalState.applicantApplications;
  return portalState.applicantApplications;
}

export function saveApplicantApplications(applications: ApplicantApplication[]): void {
  portalState = { ...portalState, applicantApplications: applications };
  emit(PORTAL_DATA_SYNCED_EVENT);
}

export type BoardDecisionType = 'Approved' | 'Rejected' | 'Returned to HR';

export function recordDirectorBoardDecisions(input: {
  applicationIds: string[];
  decision: BoardDecisionType;
  boardRemarks?: string;
  actorName?: string;
  actorRole?: UserRole;
}): HrApplication[] {
  const nextStatus =
    input.decision === 'Approved'
      ? 'Approved'
      : input.decision === 'Rejected'
        ? 'Rejected'
        : 'Shortlisted';

  const idSet = new Set(input.applicationIds);
  const updatedHr = portalState.hrApplications.map((app) =>
    idSet.has(app.id)
      ? {
          ...app,
          status: nextStatus as HrApplication['status'],
          boardRemarks: input.boardRemarks?.trim() || app.boardRemarks,
          statusRemark: input.boardRemarks?.trim() || app.statusRemark,
        }
      : app
  );
  portalState = { ...portalState, hrApplications: updatedHr };
  emit(PORTAL_DATA_SYNCED_EVENT);

  void apiClient
    .post<HrApplication[]>('/api/applications/board-decision', {
      applicationIds: input.applicationIds,
      decision: input.decision,
      boardRemarks: input.boardRemarks,
      actorName: input.actorName,
    })
    .then((res) => {
      portalState = { ...portalState, hrApplications: res.data };
      emit(PORTAL_DATA_SYNCED_EVENT);
    })
    .catch(() => {});

  return updatedHr;
}

export interface SubmitApplicationInput {
  vacancy: JobVacancy;
  candidateName: string;
  candidateEmail: string;
  qualificationSummary: string;
  experienceYears: number;
  documentsSubmitted: string[];
}

export function submitApplicantApplication(input: SubmitApplicationInput): {
  referenceNo: string;
  applicantApp: ApplicantApplication;
} {
  const today = new Date().toISOString().split('T')[0];
  const tempRef = `EDL-2026-${String(portalState.applicantApplications.length + 101).padStart(4, '0')}`;
  const tempId = `temp-app-${Date.now()}`;

  const docs =
    input.documentsSubmitted.length > 0 ? input.documentsSubmitted : ['Candidate_CV.pdf'];

  const optimisticApp: ApplicantApplication = {
    id: tempId,
    referenceNo: tempRef,
    vacancyId: input.vacancy.id,
    jobCode: input.vacancy.jobCode,
    jobTitle: input.vacancy.title,
    department: input.vacancy.department,
    location: input.vacancy.location,
    employmentType: input.vacancy.employmentType,
    appliedDate: today,
    status: 'Submitted',
    statusRemark: 'Application submitted via EDL Online Portal. Pending initial HR scrutiny.',
    currentStepIndex: 0,
    documentsSubmitted: docs,
    timeline: [
      {
        id: `tl-${Date.now()}`,
        date: today,
        status: 'Submitted',
        title: 'Application Submitted Online',
        note: `Logged in EDL Job Portal (${input.vacancy.jobCode}).`,
        actor: input.candidateName,
      },
    ],
  };

  portalState = {
    ...portalState,
    applicantApplications: [optimisticApp, ...portalState.applicantApplications],
  };
  emit(PORTAL_DATA_SYNCED_EVENT);
  syncSavedVacancyDeadlineNotifications(input.candidateEmail);

  void apiClient
    .post<ApplicantApplication>('/api/applications', {
      vacancyId: input.vacancy.id,
      candidateName: input.candidateName,
      candidateEmail: input.candidateEmail,
      qualificationSummary: input.qualificationSummary,
      experienceYears: input.experienceYears,
      documentsSubmitted: docs,
    })
    .then((res) => {
      portalState = {
        ...portalState,
        applicantApplications: portalState.applicantApplications.map((a) =>
          a.id === tempId ? res.data : a
        ),
      };
      emit(PORTAL_DATA_SYNCED_EVENT);
    })
    .catch(() => {});

  return { referenceNo: tempRef, applicantApp: optimisticApp };
}

export function resubmitApplicantDocuments(
  appId: string,
  uploadedFile: string,
  applicantNote: string,
  actorName: string,
  _candidateEmail?: string
): ApplicantApplication[] {
  const today = new Date().toISOString().split('T')[0];
  const updated = portalState.applicantApplications.map((app) =>
    app.id === appId
      ? {
          ...app,
          status: 'Under HR Review' as const,
          currentStepIndex: 1,
          statusRemark: `Candidate uploaded: ${uploadedFile}${applicantNote ? ` — "${applicantNote}"` : ''}`,
          requestedDocLabel: undefined,
          requestedInfoNote: undefined,
          documentsSubmitted: Array.from(new Set([...app.documentsSubmitted, uploadedFile])),
          timeline: [
            ...(app.timeline || []),
            {
              id: `tl-${Date.now()}`,
              date: today,
              status: 'Under HR Review' as const,
              title: 'Supporting Documents Re-submitted',
              note: `Uploaded ${uploadedFile} for HR review.`,
              actor: actorName,
            },
          ],
        }
      : app
  );
  portalState = { ...portalState, applicantApplications: updated };
  emit(PORTAL_DATA_SYNCED_EVENT);

  if (/^\d+$/.test(appId)) {
    void apiClient
      .post<ApplicantApplication>(`/api/applications/${appId}/resubmit`, {
        uploadedFile,
        applicantNote,
        actorName,
      })
      .then((res) => {
        portalState = {
          ...portalState,
          applicantApplications: portalState.applicantApplications.map((a) =>
            a.id === appId ? res.data : a
          ),
        };
        emit(PORTAL_DATA_SYNCED_EVENT);
      })
      .catch(() => {});
  }

  return updated;
}

export function withdrawApplicantApplication(
  appId: string,
  _candidateEmail?: string,
  _actorName?: string
): ApplicantApplication[] {
  const remaining = portalState.applicantApplications.filter((a) => a.id !== appId);
  portalState = { ...portalState, applicantApplications: remaining };
  emit(PORTAL_DATA_SYNCED_EVENT);

  if (/^\d+$/.test(appId)) {
    void apiClient.post(`/api/applications/${appId}/withdraw`).catch(() => {});
  }

  return remaining;
}

// ==========================================
// PORTAL NOTIFICATIONS
// ==========================================

export function getNotificationsForUser(
  role?: UserRole,
  email?: string
): PortalNotification[] {
  if (!role) return [];
  const cleanEmail = email?.trim().toLowerCase();
  const prefs = getNotificationPreferences(email);
  return portalState.notifications.filter(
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
  portalState = {
    ...portalState,
    notifications: [nextItem, ...portalState.notifications],
  };
  emit(NOTIFICATIONS_UPDATED_EVENT);

  void apiClient
    .post<PortalNotification>('/api/notifications', {
      targetRole: input.targetRole,
      targetEmail: input.targetEmail,
      title: input.title,
      category: input.category,
      statusTag: input.statusTag,
      actionRequired: Boolean(input.actionRequired),
      actionPath: input.actionPath,
    })
    .catch(() => {});

  triggerBackendPush({
    targetEmail: input.targetEmail,
    targetRole: input.targetRole,
    title: input.title,
    body: input.statusTag,
    actionPath: input.actionPath,
  });
}

export function markNotificationRead(id: string): void {
  portalState = {
    ...portalState,
    notifications: portalState.notifications.map((n) =>
      n.id === id ? { ...n, isRead: true } : n
    ),
  };
  emit(NOTIFICATIONS_UPDATED_EVENT);
  if (/^\d+$/.test(id)) {
    void apiClient.patch(`/api/notifications/${id}/read`).catch(() => {});
  }
}

export function removeNotificationById(id: string): void {
  const target = portalState.notifications.find((n) => n.id === id);
  if (target && id.startsWith('notif-deadline-')) {
    const dismissed = readLocalJson<Record<string, string>>(
      STORAGE_KEYS.DISMISSED_DEADLINE_NOTIFS,
      {}
    );
    dismissed[id] = target.statusTag;
    writeLocalJson(STORAGE_KEYS.DISMISSED_DEADLINE_NOTIFS, dismissed);
  }
  portalState = {
    ...portalState,
    notifications: portalState.notifications.filter((n) => n.id !== id),
  };
  emit(NOTIFICATIONS_UPDATED_EVENT);
  if (/^\d+$/.test(id)) {
    void apiClient.delete(`/api/notifications/${id}`).catch(() => {});
  }
}

export function markAllNotificationsReadForUser(role?: UserRole, email?: string): void {
  if (!role) return;
  const cleanEmail = email?.trim().toLowerCase();
  portalState = {
    ...portalState,
    notifications: portalState.notifications.map((n) => {
      const matches =
        n.targetRole === role &&
        (!n.targetEmail || !cleanEmail || n.targetEmail.toLowerCase() === cleanEmail);
      return matches ? { ...n, isRead: true } : n;
    }),
  };
  emit(NOTIFICATIONS_UPDATED_EVENT);
  void apiClient.patch('/api/notifications/read-all').catch(() => {});
}

export function clearNotificationsForUser(role?: UserRole, email?: string): void {
  if (!role) return;
  const cleanEmail = email?.trim().toLowerCase();
  const dismissed = readLocalJson<Record<string, string>>(
    STORAGE_KEYS.DISMISSED_DEADLINE_NOTIFS,
    {}
  );
  let dismissedChanged = false;

  portalState = {
    ...portalState,
    notifications: portalState.notifications.filter((n) => {
      const matches =
        n.targetRole === role &&
        (!n.targetEmail || !cleanEmail || n.targetEmail.toLowerCase() === cleanEmail);
      if (matches && n.id.startsWith('notif-deadline-')) {
        dismissed[n.id] = n.statusTag;
        dismissedChanged = true;
      }
      return !matches;
    }),
  };
  if (dismissedChanged) {
    writeLocalJson(STORAGE_KEYS.DISMISSED_DEADLINE_NOTIFS, dismissed);
  }
  emit(NOTIFICATIONS_UPDATED_EVENT);
  void apiClient.delete('/api/notifications').catch(() => {});
}

// ==========================================
// SAVED / BOOKMARKED VACANCIES & DEADLINE ALERTS
// ==========================================

export function getSavedVacancyIds(_email?: string): string[] {
  return portalState.savedVacancyIds;
}

export function toggleSavedVacancy(
  vacancyId: string,
  email?: string
): { savedIds: string[]; isSaved: boolean } {
  const exists = portalState.savedVacancyIds.includes(vacancyId);
  const next = exists
    ? portalState.savedVacancyIds.filter((id) => id !== vacancyId)
    : [vacancyId, ...portalState.savedVacancyIds];

  portalState = { ...portalState, savedVacancyIds: next };
  emit(SAVED_VACANCIES_UPDATED_EVENT);
  syncSavedVacancyDeadlineNotifications(email);

  if (/^\d+$/.test(vacancyId)) {
    void apiClient
      .post<{ savedIds: string[]; isSaved: boolean }>(`/api/vacancies/${vacancyId}/toggle-save`)
      .then((res) => {
        portalState = { ...portalState, savedVacancyIds: res.data.savedIds };
        emit(SAVED_VACANCIES_UPDATED_EVENT);
      })
      .catch(() => {});
  }

  return { savedIds: next, isSaved: !exists };
}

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

export function syncSavedVacancyDeadlineNotifications(email?: string): void {
  const cleanEmail = email?.trim().toLowerCase();
  if (!cleanEmail) return;

  const savedIds = portalState.savedVacancyIds;
  const appliedIds = new Set(portalState.applicantApplications.map((app) => app.vacancyId));
  const vacanciesById = new Map(portalState.vacancies.map((v) => [v.id, v]));
  const prefs = getNotificationPreferences(cleanEmail);
  const allowDeadlineAlerts = isCategoryEnabled('Deadline', prefs);
  const dismissed = readLocalJson<Record<string, string>>(
    STORAGE_KEYS.DISMISSED_DEADLINE_NOTIFS,
    {}
  );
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

  let changed = false;
  const retained: PortalNotification[] = [];
  const keptIds = new Set<string>();

  for (const item of portalState.notifications) {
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
    portalState = { ...portalState, notifications: [...toPrepend, ...retained] };
    emit(NOTIFICATIONS_UPDATED_EVENT);
  }
}

// ==========================================
// CANDIDATE HELPDESK & SUPPORT INQUIRIES
// ==========================================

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

export function getAssignedRoleForCategory(category: SupportCategory): 'HR' | 'ADMIN' {
  return SUPPORT_CATEGORY_META[category].assignedRole;
}

export function getSupportTickets(filter?: {
  applicantEmail?: string;
  assignedRole?: 'HR' | 'ADMIN';
}): SupportTicket[] {
  const all = portalState.supportTickets;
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
  const tempId = `sup-temp-${Date.now()}`;
  const ticketNo = `SUP-2026-${101 + portalState.supportTickets.length}`;
  const assignedRole = getAssignedRoleForCategory(input.category);
  const nowLabel = new Date().toLocaleString('en-US', {
    month: 'numeric',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  const optimistic: SupportTicket = {
    id: tempId,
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

  portalState = {
    ...portalState,
    supportTickets: [optimistic, ...portalState.supportTickets],
  };
  emit(SUPPORT_TICKETS_UPDATED_EVENT);

  void apiClient
    .post<SupportTicket>('/api/support', input)
    .then((res) => {
      portalState = {
        ...portalState,
        supportTickets: portalState.supportTickets.map((t) =>
          t.id === tempId ? res.data : t
        ),
      };
      emit(SUPPORT_TICKETS_UPDATED_EVENT);
    })
    .catch(() => {});

  return optimistic;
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

  const next = portalState.supportTickets.map((t) =>
    t.id === input.ticketId
      ? {
          ...t,
          status: input.status,
          staffReply: input.staffReply.trim() || t.staffReply,
          respondedBy: input.respondedBy,
          respondedRole: input.respondedRole,
          updatedAt: nowLabel,
        }
      : t
  );
  portalState = { ...portalState, supportTickets: next };
  emit(SUPPORT_TICKETS_UPDATED_EVENT);

  if (/^\d+$/.test(input.ticketId)) {
    void apiClient
      .post<SupportTicket>(`/api/support/${input.ticketId}/respond`, {
        status: input.status,
        staffReply: input.staffReply,
        respondedBy: input.respondedBy,
        respondedRole: input.respondedRole,
      })
      .then((res) => {
        portalState = {
          ...portalState,
          supportTickets: portalState.supportTickets.map((t) =>
            t.id === input.ticketId ? res.data : t
          ),
        };
        emit(SUPPORT_TICKETS_UPDATED_EVENT);
      })
      .catch(() => {});
  }

  return next;
}

// ==========================================
// CLOUD DOCUMENT STORAGE (BACKBLAZE B2)
// ==========================================

export interface UploadedDocumentPayloadRef {
  name: string;
  docType: string;
  size: string;
  storedPath: string;
}

async function fetchAndPresentDocumentBlob(
  apiUrl: string,
  fileName: string,
  forceDownload = false
): Promise<void> {
  const res = await apiClient.get<Blob>(apiUrl, { responseType: 'blob' });
  const blobUrl = window.URL.createObjectURL(res.data);

  if (forceDownload) {
    const anchor = document.createElement('a');
    anchor.href = blobUrl;
    anchor.download = fileName || 'document.pdf';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => window.URL.revokeObjectURL(blobUrl), 15000);
    return;
  }

  const opened = window.open(blobUrl, '_blank', 'noopener,noreferrer');
  if (!opened) {
    const anchor = document.createElement('a');
    anchor.href = blobUrl;
    anchor.download = fileName || 'document.pdf';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  }
  window.setTimeout(() => window.URL.revokeObjectURL(blobUrl), 60000);
}

export async function uploadVaultDocumentToBackend(
  docId: string,
  file: File
): Promise<CandidateProfile> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await apiClient.post<BackendProfileDto>(
    `/api/profile/documents/${encodeURIComponent(docId)}/upload`,
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } }
  );
  const mapped = mapProfileFromBackend(res.data);
  if (!mapped) {
    throw new Error('Failed to parse updated profile response.');
  }
  portalState = { ...portalState, profile: mapped };
  emit(PORTAL_DATA_SYNCED_EVENT);
  return mapped;
}

export async function removeVaultDocumentFileFromBackend(
  docId: string
): Promise<CandidateProfile> {
  const res = await apiClient.delete<BackendProfileDto>(
    `/api/profile/documents/${encodeURIComponent(docId)}/file`
  );
  const mapped = mapProfileFromBackend(res.data);
  if (!mapped) {
    throw new Error('Failed to parse updated profile response.');
  }
  portalState = { ...portalState, profile: mapped };
  emit(PORTAL_DATA_SYNCED_EVENT);
  return mapped;
}

export async function openVaultDocumentFromBackend(
  docId: string,
  fileName: string,
  forceDownload = false
): Promise<void> {
  const suffix = forceDownload ? '?download=true' : '';
  await fetchAndPresentDocumentBlob(
    `/api/profile/documents/${encodeURIComponent(docId)}/download${suffix}`,
    fileName,
    forceDownload
  );
}

export async function uploadApplicationFileToBackend(file: File): Promise<{
  fileName: string;
  fileSize: string;
  storedPath: string;
}> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await apiClient.post<{
    fileName: string;
    fileSize: string;
    storedPath: string;
  }>('/api/applications/documents/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
}

export async function submitApplicantApplicationToBackend(
  input: SubmitApplicationInput & { uploadedDocuments?: UploadedDocumentPayloadRef[] }
): Promise<{ referenceNo: string; applicantApp: ApplicantApplication }> {
  const docs =
    input.documentsSubmitted.length > 0 ? input.documentsSubmitted : ['Candidate_CV.pdf'];

  const res = await apiClient.post<ApplicantApplication>('/api/applications', {
    vacancyId: input.vacancy.id,
    candidateName: input.candidateName,
    candidateEmail: input.candidateEmail,
    qualificationSummary: input.qualificationSummary,
    experienceYears: input.experienceYears,
    documentsSubmitted: docs,
    uploadedDocuments: input.uploadedDocuments,
  });

  const saved = res.data;
  portalState = {
    ...portalState,
    applicantApplications: [
      saved,
      ...portalState.applicantApplications.filter((a) => a.id !== saved.id),
    ],
  };
  emit(PORTAL_DATA_SYNCED_EVENT);
  syncSavedVacancyDeadlineNotifications(input.candidateEmail);

  return { referenceNo: saved.referenceNo, applicantApp: saved };
}

export async function resubmitApplicantDocumentsWithFile(
  appId: string,
  file: File,
  applicantNote: string,
  actorName: string
): Promise<ApplicantApplication[]> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('applicantNote', applicantNote);
  formData.append('actorName', actorName);

  const res = await apiClient.post<ApplicantApplication>(
    `/api/applications/${encodeURIComponent(appId)}/resubmit-file`,
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } }
  );

  const updatedApp = res.data;
  const updatedList = portalState.applicantApplications.map((a) =>
    a.id === appId ? updatedApp : a
  );
  portalState = { ...portalState, applicantApplications: updatedList };
  emit(PORTAL_DATA_SYNCED_EVENT);
  return updatedList;
}

function buildApplicationDocumentUrl(
  appId: string,
  options: { docId?: string; fileName?: string; download?: boolean }
): string {
  const forceDownload = Boolean(options.download);
  if (options.docId && /^\d+$/.test(options.docId)) {
    const suffix = forceDownload ? '?download=true' : '';
    return `/api/applications/${encodeURIComponent(appId)}/documents/${encodeURIComponent(options.docId)}/download${suffix}`;
  }

  if (options.fileName) {
    const params = new URLSearchParams({ name: options.fileName });
    if (forceDownload) params.set('download', 'true');
    return `/api/applications/${encodeURIComponent(appId)}/documents/by-name/download?${params.toString()}`;
  }

  throw new Error('Document reference missing.');
}

export async function sendAdminUserPasswordReset(userId: string): Promise<{
  email: string;
  expiresInSeconds: number;
  resendCooldownSeconds: number;
  message: string;
}> {
  const res = await apiClient.post<{
    email: string;
    expiresInSeconds: number;
    resendCooldownSeconds: number;
    message: string;
  }>(`/api/admin/users/${encodeURIComponent(userId)}/send-password-reset`);
  return res.data;
}

export interface AuditApplicantLocationDto {
  hasLocation: boolean;
  applicantName?: string | null;
  applicantEmail?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  address?: string | null;
  district?: string | null;
  province?: string | null;
}

export async function fetchAuditApplicantLocation(
  auditLogId: string
): Promise<AuditApplicantLocationDto> {
  if (!/^\d+$/.test(auditLogId)) {
    return { hasLocation: false };
  }
  const res = await apiClient.get<AuditApplicantLocationDto>(
    `/api/admin/audit-logs/${encodeURIComponent(auditLogId)}/applicant-location`
  );
  return res.data;
}

export async function fetchApplicationDocumentBlob(
  appId: string,
  options: { docId?: string; fileName?: string }
): Promise<{ blob: Blob; contentType: string }> {
  const url = buildApplicationDocumentUrl(appId, { ...options, download: false });
  const res = await apiClient.get<Blob>(url, { responseType: 'blob' });
  const headerType =
    typeof res.headers?.['content-type'] === 'string' ? res.headers['content-type'] : '';
  return {
    blob: res.data,
    contentType: res.data.type || headerType || 'application/pdf',
  };
}

export async function openApplicationDocumentFromBackend(
  appId: string,
  options: { docId?: string; fileName?: string; download?: boolean }
): Promise<void> {
  const forceDownload = Boolean(options.download);
  const url = buildApplicationDocumentUrl(appId, options);
  await fetchAndPresentDocumentBlob(url, options.fileName || 'document.pdf', forceDownload);
}
