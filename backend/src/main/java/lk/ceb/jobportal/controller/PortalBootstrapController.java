package lk.ceb.jobportal.controller;

import lk.ceb.jobportal.dto.PortalDtos.*;
import lk.ceb.jobportal.entity.PortalSettingsEntity;
import lk.ceb.jobportal.entity.SavedVacancyEntity;
import lk.ceb.jobportal.entity.UserEntity;
import lk.ceb.jobportal.entity.UserRole;
import lk.ceb.jobportal.repository.*;
import lk.ceb.jobportal.service.PortalMapperService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.Collections;
import java.util.List;

@RestController
@RequestMapping("/api/portal")
@RequiredArgsConstructor
public class PortalBootstrapController {

    private final UserRepository userRepository;
    private final VacancyRepository vacancyRepository;
    private final SavedVacancyRepository savedVacancyRepository;
    private final ApplicationRepository applicationRepository;
    private final DepartmentRepository departmentRepository;
    private final PortalSettingsRepository portalSettingsRepository;
    private final NotificationTemplateRepository notificationTemplateRepository;
    private final NotificationRepository notificationRepository;
    private final AuditLogRepository auditLogRepository;
    private final SupportTicketRepository supportTicketRepository;
    private final PortalMapperService mapper;

    @GetMapping("/settings")
    public ResponseEntity<PortalSettingsDto> publicSettings() {
        PortalSettingsEntity settings = portalSettingsRepository.findById(1L)
                .orElseGet(this::defaultSettings);
        return ResponseEntity.ok(mapper.toPortalSettingsDto(settings));
    }

    @GetMapping("/bootstrap")
    @Transactional
    public ResponseEntity<BootstrapResponse> bootstrap(Authentication authentication) {
        UserEntity currentUser = userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));

        UserRole role = currentUser.getRole();
        boolean isApplicant = role == UserRole.APPLICANT;

        List<VacancyDto> vacancies = (isApplicant
                ? vacancyRepository.findByStatusOrderByClosingDateAsc("PUBLISHED")
                : vacancyRepository.findAllByOrderByCreatedAtDescIdDesc())
                .stream()
                .map(v -> mapper.toVacancyDto(v, !isApplicant))
                .toList();

        List<HrApplicationDto> hrApps = isApplicant
                ? Collections.emptyList()
                : applicationRepository.findAllByOrderByAppliedDateDescIdDesc()
                        .stream()
                        .map(mapper::toHrApplicationDto)
                        .toList();

        List<ApplicantApplicationDto> applicantApps = isApplicant
                ? applicationRepository.findByCandidateEmailIgnoreCaseOrderByAppliedDateDescIdDesc(currentUser.getEmail())
                        .stream()
                        .map(mapper::toApplicantApplicationDto)
                        .toList()
                : Collections.emptyList();

        List<String> savedVacancyIds = savedVacancyRepository
                .findByUserEmailIgnoreCaseOrderByCreatedAtDesc(currentUser.getEmail())
                .stream()
                .map(SavedVacancyEntity::getVacancyId)
                .map(String::valueOf)
                .toList();

        List<SystemUserDto> users = isApplicant
                ? Collections.emptyList()
                : userRepository.findAll().stream().map(mapper::toSystemUserDto).toList();

        List<DepartmentDto> departments = departmentRepository.findAllByOrderByIdAsc()
                .stream()
                .map(mapper::toDepartmentDto)
                .toList();

        PortalSettingsDto settingsDto = mapper.toPortalSettingsDto(
                portalSettingsRepository.findById(1L).orElseGet(this::defaultSettings)
        );

        List<NotificationTemplateDto> templates = (role == UserRole.ADMIN || role == UserRole.HR)
                ? notificationTemplateRepository.findAllByOrderByIdAsc()
                        .stream()
                        .map(mapper::toTemplateDto)
                        .toList()
                : Collections.emptyList();

        String cleanEmail = currentUser.getEmail().trim().toLowerCase();
        List<PortalNotificationDto> notifications = notificationRepository.findAllByOrderByCreatedAtDescIdDesc()
                .stream()
                .filter(n -> role.name().equalsIgnoreCase(n.getTargetRole())
                        && (n.getTargetEmail() == null || n.getTargetEmail().equalsIgnoreCase(cleanEmail)))
                .map(mapper::toNotificationDto)
                .toList();

        List<AuditLogDto> auditLogs = role == UserRole.ADMIN
                ? auditLogRepository.findAllByOrderByTimestampDesc()
                        .stream()
                        .map(mapper::toAuditLogDto)
                        .toList()
                : Collections.emptyList();

        List<SupportTicketDto> supportTickets = (isApplicant
                ? supportTicketRepository.findByApplicantEmailIgnoreCaseOrderByCreatedAtDescIdDesc(cleanEmail)
                : supportTicketRepository.findAllByOrderByCreatedAtDescIdDesc())
                .stream()
                .map(mapper::toSupportTicketDto)
                .toList();

        CandidateProfileDto profileDto = isApplicant
                ? mapper.toProfileDto(mapper.getOrCreateProfile(currentUser), currentUser)
                : null;

        return ResponseEntity.ok(new BootstrapResponse(
                vacancies,
                hrApps,
                applicantApps,
                savedVacancyIds,
                users,
                departments,
                settingsDto,
                templates,
                notifications,
                auditLogs,
                supportTickets,
                profileDto
        ));
    }

    private PortalSettingsEntity defaultSettings() {
        return PortalSettingsEntity.builder()
                .id(1L)
                .recruitmentCycle("2026/2027")
                .maxUploadSizeMb(5)
                .allowedFileTypes("PDF_ONLY")
                .sessionTimeoutMinutes(30)
                .allowApplicantRegistration(true)
                .requireJpCertificationNotice(true)
                .automatedCandidateAlerts(true)
                .maintenanceMode(false)
                .announcementBanner("")
                .build();
    }
}
