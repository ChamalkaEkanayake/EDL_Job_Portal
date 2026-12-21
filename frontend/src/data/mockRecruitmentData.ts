import type { JobVacancy, ApplicationStatus, UserRole, HrApplication } from '../types';

export interface ApplicationTimelineEvent {
  id: string;
  date: string;
  status: ApplicationStatus;
  title: string;
  note: string;
  actor: string;
}

export interface CallLetterDetails {
  type: string;
  date: string;
  time: string;
  venue: string;
  indexNo?: string;
  instructions: string[];
}

export interface ApplicantApplication {
  id: string;
  referenceNo: string;
  vacancyId: string;
  jobCode?: string;
  jobTitle: string;
  department: string;
  location: string;
  employmentType?: 'Full-time' | 'Contract' | 'Permanent';
  appliedDate: string;
  status: ApplicationStatus;
  statusRemark?: string;
  currentStepIndex: number; // 0 to 4
  documentsSubmitted: string[];
  requestedInfoNote?: string;
  requestedDocLabel?: string;
  callLetter?: CallLetterDetails;
  timeline?: ApplicationTimelineEvent[];
}

export interface EducationEntry {
  id: string;
  title: string;
  institution: string;
  fieldOfStudy: string;
  completionYear: string;
  gradeOrClass: string;
  professionalBody?: string;
}

export interface WorkExperienceEntry {
  id: string;
  role: string;
  organization: string;
  startDate: string;
  endDate: string;
  currentlyWorking: boolean;
  responsibilities: string;
}

export interface VaultDocument {
  id: string;
  slotKey?: string;
  label: string;
  description: string;
  required: boolean;
  fileName?: string;
  uploadedDate?: string;
  fileSize?: string;
  hasFile?: boolean;
}

export interface CandidateProfile {
  fullName: string;
  nic: string;
  dob: string;
  gender: 'Male' | 'Female' | 'Prefer not to say';
  email: string;
  phone: string;
  address: string;
  district: string;
  province: string;
  latitude?: number;
  longitude?: number;
  bio: string;
  education: EducationEntry[];
  experience: WorkExperienceEntry[];
  documents: VaultDocument[];
}

export interface SystemUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department: string;
  status: 'Active' | 'Suspended';
  lastActive: string;
  createdAt: string;
}

export interface DepartmentItem {
  id: string;
  code: string;
  name: string;
  headOfDivision: string;
  assignedHrCoordinator?: string;
  location: string;
  status: 'Active' | 'Inactive';
  openVacancies: number;
}

export interface PortalSettings {
  recruitmentCycle: string;
  maxUploadSizeMb: number;
  allowedFileTypes: 'PDF_ONLY' | 'PDF_AND_IMAGES';
  sessionTimeoutMinutes: number;
  allowApplicantRegistration: boolean;
  requireJpCertificationNotice: boolean;
  automatedCandidateAlerts: boolean;
  maintenanceMode: boolean;
  announcementBanner: string;
}

export const DEFAULT_PORTAL_SETTINGS: PortalSettings = {
  recruitmentCycle: '2026/2027',
  maxUploadSizeMb: 5,
  allowedFileTypes: 'PDF_ONLY',
  sessionTimeoutMinutes: 30,
  allowApplicantRegistration: true,
  requireJpCertificationNotice: true,
  automatedCandidateAlerts: true,
  maintenanceMode: false,
  announcementBanner: '',
};

export type NotificationEventKey =
  | 'APPLICATION_SUBMITTED'
  | 'FURTHER_INFO_REQUESTED'
  | 'SHORTLISTED_CALL_LETTER'
  | 'BOARD_APPROVED';

export interface NotificationTemplate {
  id: string;
  eventKey: NotificationEventKey;
  title: string;
  triggerStatus: string;
  channels: {
    email: boolean;
    sms: boolean;
    portalAlert: boolean;
  };
  subject: string;
  body: string;
  footerDisclaimer: string;
  lastUpdated: string;
}

export const DEFAULT_NOTIFICATION_TEMPLATES: NotificationTemplate[] = [
  {
    id: 'tpl-submitted',
    eventKey: 'APPLICATION_SUBMITTED',
    title: 'Application Acknowledgement',
    triggerStatus: 'Submitted',
    channels: { email: true, sms: true, portalAlert: true },
    subject: 'EDL Recruitment: Application Received ({{referenceNo}}) — {{jobTitle}}',
    body: 'Dear {{candidateName}},\n\nYour application for the position of {{jobTitle}} under {{division}} has been successfully registered with reference number {{referenceNo}} on {{date}}.\n\nYou may monitor preliminary HR screening updates directly from your Candidate Dashboard.',
    footerDisclaimer:
      'Electricity Distribution Lanka (EDL) never charges application or processing fees. Report suspicious requests to 1987.',
    lastUpdated: '2026-11-18',
  },
  {
    id: 'tpl-further-info',
    eventKey: 'FURTHER_INFO_REQUESTED',
    title: 'Further Information / Document Re-upload',
    triggerStatus: 'Requires Further Information',
    channels: { email: true, sms: true, portalAlert: true },
    subject: 'Action Required ({{referenceNo}}): Additional Verification Needed for {{jobTitle}}',
    body: 'Dear {{candidateName}},\n\nDuring preliminary scrutiny of your application ({{referenceNo}}) for {{jobTitle}}, the HR Recruitment Unit noted the following requirement:\n\n"{{remark}}"\n\nPlease sign in to the EDL Job Portal and upload a clear JP-certified PDF copy before the specified deadline.',
    footerDisclaimer:
      'Applications with unverified scans will not proceed to technical eligibility scoring under the SOR.',
    lastUpdated: '2026-11-20',
  },
  {
    id: 'tpl-shortlisted',
    eventKey: 'SHORTLISTED_CALL_LETTER',
    title: 'Written Exam / Interview Call Letter',
    triggerStatus: 'Shortlisted',
    channels: { email: true, sms: true, portalAlert: true },
    subject: 'Official Call Letter ({{referenceNo}}): Shortlisted for {{jobTitle}}',
    body: 'Dear {{candidateName}},\n\nCongratulations. Your application ({{referenceNo}}) for {{jobTitle}} ({{division}}) has been shortlisted.\n\nPlease log in to "My Applications" on the EDL Job Portal to download and print your official Written Aptitude / Interview Call Letter scheduled for {{date}}.',
    footerDisclaimer:
      'Bring your original NIC and original academic certificates to the examination/interview venue.',
    lastUpdated: '2026-11-22',
  },
  {
    id: 'tpl-approved',
    eventKey: 'BOARD_APPROVED',
    title: 'Director Board Approval & Offer Dispatch',
    triggerStatus: 'Approved',
    channels: { email: true, sms: false, portalAlert: true },
    subject: 'Appointment Approval Notice ({{referenceNo}}) — Electricity Distribution Lanka',
    body: 'Dear {{candidateName}},\n\nWe are pleased to inform you that the EDL Board of Directors has approved your selection for the post of {{jobTitle}} ({{division}}) under reference {{referenceNo}}.\n\nYour formal appointment offer letter is being dispatched via registered post and official email.',
    footerDisclaimer:
      'Recruitment & Selection Branch, Electricity Distribution Lanka Head Office, Colombo 02.',
    lastUpdated: '2026-11-24',
  },
];

export type AuditCategory = 'AUTH' | 'RECRUITMENT' | 'USER_ADMIN' | 'SYSTEM';
export type AuditSeverity = 'INFO' | 'WARNING' | 'CRITICAL';

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  target: string;
  category: AuditCategory;
  severity: AuditSeverity;
  ipAddress: string;
  details: string;
}

export type { JobVacancy, HrApplication, ApplicationStatus, UserRole };
