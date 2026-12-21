package lk.ceb.jobportal.service;

import lk.ceb.jobportal.dto.PortalDtos.*;
import lk.ceb.jobportal.dto.PushDtos.SendPushRequest;
import lk.ceb.jobportal.entity.*;
import lk.ceb.jobportal.repository.ApplicationRepository;
import lk.ceb.jobportal.repository.AuditLogRepository;
import lk.ceb.jobportal.repository.CandidateProfileRepository;
import lk.ceb.jobportal.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Period;
import java.time.format.DateTimeFormatter;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

@Service
@RequiredArgsConstructor
public class PortalMapperService {

    private static final DateTimeFormatter DISPLAY_DT = DateTimeFormatter.ofPattern("M/d/yyyy, h:mm a");

    private final AuditLogRepository auditLogRepository;
    private final NotificationRepository notificationRepository;
    private final CandidateProfileRepository candidateProfileRepository;
    private final ApplicationRepository applicationRepository;
    private final FcmPushService fcmPushService;
    private final PortalEventBroadcaster eventBroadcaster;

    public long countApplicantsForVacancy(VacancyEntity v) {
        if (v == null || v.getId() == null) return 0;
        if (v.getClosingDate() != null) {
            return applicationRepository.countByVacancyIdAndAppliedDateLessThanEqual(v.getId(), v.getClosingDate());
        }
        return applicationRepository.countByVacancyId(v.getId());
    }

    public String resolveCallMode(VacancyEntity v, long applicantCount) {
        if (v == null) return "INTERVIEW";
        String mode = v.getSelectionMode() != null ? v.getSelectionMode().trim().toUpperCase() : "AUTO";
        if ("EXAM".equals(mode)) return "EXAM";
        if ("INTERVIEW".equals(mode)) return "INTERVIEW";
        int threshold = (v.getExamThreshold() != null && v.getExamThreshold() > 0) ? v.getExamThreshold() : 50;
        return applicantCount > threshold ? "EXAM" : "INTERVIEW";
    }

    public VacancyDto toVacancyDto(VacancyEntity v) {
        return toVacancyDto(v, false);
    }

    public VacancyDto toVacancyDto(VacancyEntity v, boolean includeInternalRule) {
        Integer examThreshold = null;
        String selectionMode = null;
        Integer applicantCount = null;
        String resolvedCallMode = null;

        if (includeInternalRule) {
            long count = countApplicantsForVacancy(v);
            examThreshold = (v.getExamThreshold() != null && v.getExamThreshold() > 0) ? v.getExamThreshold() : 50;
            selectionMode = (v.getSelectionMode() != null && !v.getSelectionMode().isBlank())
                    ? v.getSelectionMode().trim().toUpperCase()
                    : "AUTO";
            applicantCount = Math.toIntExact(count);
            resolvedCallMode = resolveCallMode(v, count);
        }

        return new VacancyDto(
                String.valueOf(v.getId()),
                v.getJobCode(),
                v.getTitle(),
                v.getDepartment(),
                v.getLocation(),
                v.getEmploymentType(),
                v.getVacanciesCount() != null ? v.getVacanciesCount() : 1,
                v.getClosingDate() != null ? v.getClosingDate().toString() : "",
                v.getDescription(),
                splitLines(v.getQualifications()),
                splitLines(v.getRequirements()),
                v.getStatus(),
                v.getCreatedAt() != null ? v.getCreatedAt().toString() : "",
                examThreshold,
                selectionMode,
                applicantCount,
                resolvedCallMode
        );
    }

    public HrApplicationDto toHrApplicationDto(ApplicationEntity a) {
        VacancyEntity vac = a.getVacancy();
        return new HrApplicationDto(
                String.valueOf(a.getId()),
                a.getReferenceNo(),
                a.getCandidateName(),
                a.getCandidateNic(),
                a.getCandidateEmail(),
                a.getCandidatePhone() != null ? a.getCandidatePhone() : "",
                a.getAge() != null ? a.getAge() : 26,
                a.getGender() != null ? a.getGender() : "Other",
                a.getDistrict() != null ? a.getDistrict() : "Colombo",
                vac != null ? String.valueOf(vac.getId()) : "",
                vac != null ? vac.getJobCode() : "",
                vac != null ? vac.getTitle() : "",
                vac != null ? vac.getDepartment() : "",
                a.getAppliedDate() != null ? a.getAppliedDate().toString() : "",
                a.getStatus(),
                a.getStatusRemark(),
                a.getIneligibleReason(),
                a.getRequestedDocLabel(),
                a.getRequestedInfoNote(),
                a.getEducationSummary() != null ? a.getEducationSummary() : "",
                a.getExperienceYears() != null ? a.getExperienceYears() : 0,
                a.getDocuments().stream()
                        .map(d -> new HrDocumentDto(
                                String.valueOf(d.getId()),
                                d.getName(),
                                d.getDocType(),
                                d.getStatus(),
                                d.getFileSize() != null ? d.getFileSize() : "1.0 MB"
                        ))
                        .toList(),
                buildCallLetter(a),
                a.getExamMarks(),
                a.getInterviewMarks(),
                a.getMeritRank(),
                a.getHrRemarks(),
                a.getBoardRemarks()
        );
    }

    public ApplicantApplicationDto toApplicantApplicationDto(ApplicationEntity a) {
        VacancyEntity vac = a.getVacancy();
        return new ApplicantApplicationDto(
                String.valueOf(a.getId()),
                a.getReferenceNo(),
                vac != null ? String.valueOf(vac.getId()) : "",
                vac != null ? vac.getJobCode() : "",
                vac != null ? vac.getTitle() : "",
                vac != null ? vac.getDepartment() : "",
                vac != null ? vac.getLocation() : "",
                vac != null ? vac.getEmploymentType() : "Permanent",
                a.getAppliedDate() != null ? a.getAppliedDate().toString() : "",
                a.getStatus(),
                a.getStatusRemark(),
                computeStepIndex(a.getStatus()),
                a.getDocuments().stream().map(ApplicationDocumentEntity::getName).toList(),
                a.getRequestedInfoNote(),
                a.getRequestedDocLabel(),
                buildCallLetter(a),
                a.getTimeline().stream()
                        .map(t -> new TimelineEventDto(
                                String.valueOf(t.getId()),
                                t.getEventTime() != null ? t.getEventTime().toLocalDate().toString() : "",
                                t.getStatus(),
                                t.getTitle(),
                                t.getNote() != null ? t.getNote() : "",
                                t.getActor()
                        ))
                        .toList()
        );
    }

    public CandidateProfileEntity getOrCreateProfile(UserEntity user) {
        return candidateProfileRepository.findByUserId(user.getId())
                .orElseGet(() -> {
                    CandidateProfileEntity created = CandidateProfileEntity.builder()
                            .user(user)
                            .nic("")
                            .gender("Prefer not to say")
                            .phone("")
                            .address("")
                            .district("")
                            .province("Western Province")
                            .bio("")
                            .build();
                    created.getDocuments().addAll(List.of(
                            CandidateVaultDocumentEntity.builder().profile(created).slotKey("CV").label("Curriculum Vitae (CV / Resume)").required(true).build(),
                            CandidateVaultDocumentEntity.builder().profile(created).slotKey("NIC").label("National Identity Card (NIC Copy)").required(true).build(),
                            CandidateVaultDocumentEntity.builder().profile(created).slotKey("DEGREE").label("Degree / Academic Certificate (JP Certified)").required(true).build(),
                            CandidateVaultDocumentEntity.builder().profile(created).slotKey("EXPERIENCE").label("Service / Experience Letters").required(false).build(),
                            CandidateVaultDocumentEntity.builder().profile(created).slotKey("BIRTH").label("Birth Certificate").required(false).build()
                    ));
                    return candidateProfileRepository.save(created);
                });
    }

    public CandidateProfileDto toProfileDto(CandidateProfileEntity p, UserEntity user) {
        return new CandidateProfileDto(
                user.getName(),
                p.getNic() != null ? p.getNic() : "",
                p.getDob() != null ? p.getDob().toString() : "",
                p.getGender() != null ? p.getGender() : "Prefer not to say",
                user.getEmail(),
                p.getPhone() != null ? p.getPhone() : "",
                p.getAddress() != null ? p.getAddress() : "",
                p.getDistrict() != null ? p.getDistrict() : "",
                p.getProvince() != null ? p.getProvince() : "Western Province",
                p.getLatitude(),
                p.getLongitude(),
                p.getBio() != null ? p.getBio() : "",
                p.getEducations().stream()
                        .map(e -> new EducationDto(
                                String.valueOf(e.getId()),
                                e.getTitle(),
                                e.getInstitution(),
                                e.getFieldOfStudy() != null ? e.getFieldOfStudy() : "",
                                e.getCompletionYear() != null ? e.getCompletionYear() : "",
                                e.getGradeOrClass() != null ? e.getGradeOrClass() : "",
                                e.getProfessionalBody()
                        ))
                        .toList(),
                p.getExperiences().stream()
                        .map(e -> new ExperienceDto(
                                String.valueOf(e.getId()),
                                e.getRole(),
                                e.getOrganization(),
                                e.getStartDate(),
                                e.getEndDate(),
                                Boolean.TRUE.equals(e.getCurrentlyWorking()),
                                e.getResponsibilities() != null ? e.getResponsibilities() : ""
                        ))
                        .toList(),
                p.getDocuments().stream()
                        .map(d -> new VaultDocumentDto(
                                String.valueOf(d.getId()),
                                d.getSlotKey(),
                                d.getLabel(),
                                Boolean.TRUE.equals(d.getRequired()),
                                d.getFileName(),
                                d.getFileSize(),
                                d.getUploadedDate() != null ? d.getUploadedDate().toString() : null
                        ))
                        .toList()
        );
    }

    public SystemUserDto toSystemUserDto(UserEntity u) {
        return new SystemUserDto(
                String.valueOf(u.getId()),
                u.getName(),
                u.getEmail(),
                u.getRole(),
                u.getDepartment(),
                u.getStatus(),
                u.getLastActive() != null ? u.getLastActive().format(DISPLAY_DT) : "Never",
                u.getCreatedAt() != null ? u.getCreatedAt().toLocalDate().toString() : ""
        );
    }

    public DepartmentDto toDepartmentDto(DepartmentEntity d) {
        return new DepartmentDto(
                String.valueOf(d.getId()),
                d.getCode(),
                d.getName(),
                d.getHeadOfDivision(),
                d.getAssignedHrCoordinator() != null ? d.getAssignedHrCoordinator() : "",
                d.getLocation(),
                d.getStatus()
        );
    }

    public PortalSettingsDto toPortalSettingsDto(PortalSettingsEntity s) {
        return new PortalSettingsDto(
                s.getRecruitmentCycle(),
                s.getMaxUploadSizeMb(),
                s.getAllowedFileTypes(),
                s.getSessionTimeoutMinutes(),
                Boolean.TRUE.equals(s.getAllowApplicantRegistration()),
                Boolean.TRUE.equals(s.getRequireJpCertificationNotice()),
                Boolean.TRUE.equals(s.getAutomatedCandidateAlerts()),
                Boolean.TRUE.equals(s.getMaintenanceMode()),
                s.getAnnouncementBanner() != null ? s.getAnnouncementBanner() : ""
        );
    }

    public NotificationTemplateDto toTemplateDto(NotificationTemplateEntity t) {
        return new NotificationTemplateDto(
                String.valueOf(t.getId()),
                t.getEventKey(),
                t.getTitle(),
                t.getTriggerStatus(),
                Boolean.TRUE.equals(t.getEmailEnabled()),
                Boolean.TRUE.equals(t.getSmsEnabled()),
                Boolean.TRUE.equals(t.getPortalEnabled()),
                t.getSubject(),
                t.getBody(),
                t.getFooterDisclaimer() != null ? t.getFooterDisclaimer() : "",
                t.getLastUpdated() != null ? t.getLastUpdated().toString() : ""
        );
    }

    public AuditLogDto toAuditLogDto(AuditLogEntity a) {
        return new AuditLogDto(
                String.valueOf(a.getId()),
                a.getTimestamp() != null ? a.getTimestamp().format(DISPLAY_DT) : "",
                a.getActorName(),
                a.getActorRole(),
                a.getAction(),
                a.getTarget(),
                a.getCategory(),
                a.getSeverity(),
                a.getIpAddress(),
                a.getDetails() != null ? a.getDetails() : ""
        );
    }

    public PortalNotificationDto toNotificationDto(NotificationEntity n) {
        return new PortalNotificationDto(
                String.valueOf(n.getId()),
                n.getTargetRole(),
                n.getTargetEmail(),
                n.getTitle(),
                n.getCategory(),
                n.getStatusTag(),
                Boolean.TRUE.equals(n.getActionRequired()),
                n.getActionPath(),
                n.getCreatedAt() != null ? n.getCreatedAt().format(DISPLAY_DT) : "",
                Boolean.TRUE.equals(n.getIsRead())
        );
    }

    public SupportTicketDto toSupportTicketDto(SupportTicketEntity t) {
        return new SupportTicketDto(
                String.valueOf(t.getId()),
                t.getTicketNo(),
                t.getApplicantName(),
                t.getApplicantEmail(),
                t.getCategory(),
                t.getAssignedRole(),
                t.getReferenceNo(),
                t.getSubject(),
                t.getMessage(),
                t.getStatus(),
                t.getStaffReply(),
                t.getRespondedBy(),
                t.getRespondedRole(),
                t.getCreatedAt() != null ? t.getCreatedAt().format(DISPLAY_DT) : "",
                t.getUpdatedAt() != null ? t.getUpdatedAt().format(DISPLAY_DT) : ""
        );
    }

    public NotificationEntity pushPortalNotification(
            String targetRole,
            String targetEmail,
            String title,
            String category,
            String statusTag,
            boolean actionRequired,
            String actionPath
    ) {
        NotificationEntity saved = notificationRepository.save(NotificationEntity.builder()
                .targetRole(targetRole)
                .targetEmail(targetEmail != null && !targetEmail.isBlank() ? targetEmail.trim().toLowerCase() : null)
                .title(title)
                .category(category)
                .statusTag(statusTag)
                .actionRequired(actionRequired)
                .actionPath(actionPath)
                .isRead(false)
                .createdAt(LocalDateTime.now())
                .build());

        eventBroadcaster.publish(saved.getTargetRole(), saved.getTargetEmail());

        try {
            fcmPushService.sendPush(new SendPushRequest(
                    saved.getTargetEmail(),
                    saved.getTargetRole(),
                    saved.getTitle(),
                    saved.getStatusTag(),
                    saved.getActionPath()
            ));
        } catch (Exception ignored) {
            // Do not fail business request if FCM delivery is unconfigured
        }

        return saved;
    }

    public void appendAudit(
            String actorName,
            String actorRole,
            String action,
            String target,
            String category,
            String severity,
            String details
    ) {
        auditLogRepository.save(AuditLogEntity.builder()
                .actorName(actorName)
                .actorRole(actorRole)
                .action(action)
                .target(target)
                .category(category)
                .severity(severity != null ? severity : "INFO")
                .ipAddress("127.0.0.1")
                .details(details)
                .build());
    }

    public int calculateAge(LocalDate dob) {
        if (dob == null) return 26;
        int years = Period.between(dob, LocalDate.now()).getYears();
        return years > 16 ? years : 26;
    }

    public List<String> splitLines(String raw) {
        if (raw == null || raw.isBlank()) return Collections.emptyList();
        return Arrays.stream(raw.split("\\r?\\n"))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
    }

    public String joinLines(List<String> lines) {
        if (lines == null || lines.isEmpty()) return "";
        return String.join("\n", lines.stream().map(String::trim).filter(s -> !s.isEmpty()).toList());
    }

    private CallLetterDto buildCallLetter(ApplicationEntity a) {
        if (a.getCallLetterType() == null || a.getCallLetterType().isBlank()) return null;
        return new CallLetterDto(
                a.getCallLetterType(),
                a.getCallLetterDate() != null ? a.getCallLetterDate() : "",
                a.getCallLetterTime() != null ? a.getCallLetterTime() : "",
                a.getCallLetterVenue() != null ? a.getCallLetterVenue() : "",
                a.getCallLetterIndex(),
                splitLines(a.getCallLetterInstructions())
        );
    }

    private int computeStepIndex(String status) {
        if (status == null) return 0;
        return switch (status) {
            case "Submitted" -> 0;
            case "Under HR Review", "Requires Further Information" -> 1;
            case "Eligible", "Ineligible" -> 2;
            case "Shortlisted", "Forwarded to Director Board" -> 3;
            case "Approved", "Rejected" -> 4;
            default -> 0;
        };
    }
}
