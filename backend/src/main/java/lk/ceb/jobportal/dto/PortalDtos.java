package lk.ceb.jobportal.dto;

import lk.ceb.jobportal.entity.UserRole;

import java.util.List;

public final class PortalDtos {

    private PortalDtos() {
    }

    public record VacancyDto(
            String id,
            String jobCode,
            String title,
            String department,
            String location,
            String employmentType,
            int vacanciesCount,
            String closingDate,
            String description,
            List<String> qualifications,
            List<String> requirements,
            String status,
            String createdAt,
            Integer examThreshold,
            String selectionMode,
            Integer applicantCount,
            String resolvedCallMode
    ) {
    }

    public record VacancyRequest(
            String jobCode,
            String title,
            String department,
            String location,
            String employmentType,
            Integer vacanciesCount,
            String closingDate,
            String description,
            List<String> qualifications,
            List<String> requirements,
            String status,
            Integer examThreshold,
            String selectionMode
    ) {
    }

    public record HrDocumentDto(
            String id,
            String name,
            String type,
            String status,
            String size,
            boolean hasFile
    ) {
    }

    public record CallLetterDto(
            String type,
            String date,
            String time,
            String venue,
            String indexNo,
            List<String> instructions
    ) {
    }

    public record TimelineEventDto(
            String id,
            String date,
            String status,
            String title,
            String note,
            String actor
    ) {
    }

    public record HrApplicationDto(
            String id,
            String referenceNo,
            String candidateName,
            String candidateNic,
            String candidateEmail,
            String candidatePhone,
            int age,
            String gender,
            String district,
            String vacancyId,
            String jobCode,
            String jobTitle,
            String department,
            String appliedDate,
            String status,
            String statusRemark,
            String ineligibleReason,
            String requestedDocLabel,
            String requestedInfoNote,
            String educationSummary,
            int experienceYears,
            List<HrDocumentDto> documents,
            CallLetterDto callLetter,
            Integer examMarks,
            Integer interviewMarks,
            Integer meritRank,
            String hrRemarks,
            String boardRemarks
    ) {
    }

    public record ApplicantApplicationDto(
            String id,
            String referenceNo,
            String vacancyId,
            String jobCode,
            String jobTitle,
            String department,
            String location,
            String employmentType,
            String appliedDate,
            String status,
            String statusRemark,
            int currentStepIndex,
            List<String> documentsSubmitted,
            String requestedInfoNote,
            String requestedDocLabel,
            CallLetterDto callLetter,
            List<TimelineEventDto> timeline
    ) {
    }

    public record UploadedDocumentRef(
            String name,
            String docType,
            String size,
            String storedPath
    ) {
    }

    public record UploadedFileResponse(
            String fileName,
            String fileSize,
            String storedPath
    ) {
    }

    public record SubmitApplicationRequest(
            String vacancyId,
            String candidateName,
            String candidateEmail,
            String qualificationSummary,
            Integer experienceYears,
            List<String> documentsSubmitted,
            List<UploadedDocumentRef> uploadedDocuments
    ) {
    }

    public record ResubmitDocumentsRequest(
            String uploadedFile,
            String applicantNote,
            String actorName
    ) {
    }

    public record UpdateApplicationRequest(
            String status,
            String statusRemark,
            String ineligibleReason,
            String requestedDocLabel,
            String requestedInfoNote,
            Integer examMarks,
            Integer interviewMarks,
            Integer meritRank,
            String hrRemarks,
            String boardRemarks,
            CallLetterDto callLetter,
            List<HrDocumentDto> documents,
            String timelineTitle,
            String timelineNote
    ) {
    }

    public record BoardDecisionRequest(
            List<String> applicationIds,
            String decision,
            String boardRemarks,
            String actorName
    ) {
    }

    public record EducationDto(
            String id,
            String title,
            String institution,
            String fieldOfStudy,
            String completionYear,
            String gradeOrClass,
            String professionalBody
    ) {
    }

    public record CvParseResponse(
            String fileName,
            int pageCount,
            int extractedCharacters,
            List<EducationDto> qualifications,
            String message
    ) {
    }

    public record ExperienceDto(
            String id,
            String role,
            String organization,
            String startDate,
            String endDate,
            boolean currentlyWorking,
            String responsibilities
    ) {
    }

    public record VaultDocumentDto(
            String id,
            String slotKey,
            String label,
            boolean required,
            String fileName,
            String fileSize,
            String uploadedDate,
            boolean hasFile
    ) {
    }

    public record CandidateProfileDto(
            String fullName,
            String nic,
            String dob,
            String gender,
            String email,
            String phone,
            String address,
            String district,
            String province,
            Double latitude,
            Double longitude,
            String bio,
            List<EducationDto> education,
            List<ExperienceDto> experience,
            List<VaultDocumentDto> documents
    ) {
    }

    public record ChangePasswordRequest(
            String currentPassword,
            String newPassword
    ) {
    }

    public record SystemUserDto(
            String id,
            String name,
            String email,
            UserRole role,
            String department,
            String status,
            String lastActive,
            String createdAt
    ) {
    }

    public record CreateUserRequest(
            String name,
            String email,
            String role,
            String department,
            String status,
            String password
    ) {
    }

    public record UpdateUserRequest(
            String name,
            String role,
            String department,
            String status
    ) {
    }

    public record DepartmentDto(
            String id,
            String code,
            String name,
            String headOfDivision,
            String assignedHrCoordinator,
            String location,
            String status
    ) {
    }

    public record PortalSettingsDto(
            String recruitmentCycle,
            int maxUploadSizeMb,
            String allowedFileTypes,
            int sessionTimeoutMinutes,
            boolean allowApplicantRegistration,
            boolean requireJpCertificationNotice,
            boolean automatedCandidateAlerts,
            boolean maintenanceMode,
            String announcementBanner
    ) {
    }

    public record NotificationTemplateDto(
            String id,
            String eventKey,
            String title,
            String triggerStatus,
            boolean emailEnabled,
            boolean smsEnabled,
            boolean portalEnabled,
            String subject,
            String body,
            String footerDisclaimer,
            String lastUpdated
    ) {
    }

    public record AuditLogDto(
            String id,
            String timestamp,
            String actorName,
            String actorRole,
            String action,
            String target,
            String category,
            String severity,
            String ipAddress,
            String details
    ) {
    }

    public record CreateAuditLogRequest(
            String actorName,
            String actorRole,
            String action,
            String target,
            String category,
            String severity,
            String details
    ) {
    }

    public record PortalNotificationDto(
            String id,
            String targetRole,
            String targetEmail,
            String title,
            String category,
            String statusTag,
            boolean actionRequired,
            String actionPath,
            String timestamp,
            boolean isRead
    ) {
    }

    public record CreateNotificationRequest(
            String targetRole,
            String targetEmail,
            String title,
            String category,
            String statusTag,
            boolean actionRequired,
            String actionPath
    ) {
    }

    public record SupportTicketDto(
            String id,
            String ticketNo,
            String applicantName,
            String applicantEmail,
            String category,
            String assignedRole,
            String referenceNo,
            String subject,
            String message,
            String status,
            String staffReply,
            String respondedBy,
            String respondedRole,
            String createdAt,
            String updatedAt
    ) {
    }

    public record CreateSupportTicketRequest(
            String applicantName,
            String applicantEmail,
            String category,
            String referenceNo,
            String subject,
            String message
    ) {
    }

    public record RespondSupportTicketRequest(
            String status,
            String staffReply,
            String respondedBy,
            String respondedRole
    ) {
    }

    public record BootstrapResponse(
            List<VacancyDto> vacancies,
            List<HrApplicationDto> hrApplications,
            List<ApplicantApplicationDto> applicantApplications,
            List<String> savedVacancyIds,
            List<SystemUserDto> systemUsers,
            List<DepartmentDto> departments,
            PortalSettingsDto portalSettings,
            List<NotificationTemplateDto> notificationTemplates,
            List<PortalNotificationDto> notifications,
            List<AuditLogDto> auditLogs,
            List<SupportTicketDto> supportTickets,
            CandidateProfileDto profile
    ) {
    }
}
