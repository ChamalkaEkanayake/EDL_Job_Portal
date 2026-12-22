package lk.ceb.jobportal.controller;

import lk.ceb.jobportal.dto.AuthDtos.SendPasswordResetOtpResponse;
import lk.ceb.jobportal.dto.PortalDtos.*;
import lk.ceb.jobportal.entity.*;
import lk.ceb.jobportal.repository.*;
import lk.ceb.jobportal.service.AuthService;
import lk.ceb.jobportal.service.MaintenanceService;
import lk.ceb.jobportal.service.PortalMapperService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private static final Pattern APP_REF_PATTERN = Pattern.compile("(EDL-\\d{4}-\\d+)");
    private static final Pattern EMAIL_PATTERN = Pattern.compile("[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}");

    public record ApplicantLocationResponse(
            boolean hasLocation,
            String applicantName,
            String applicantEmail,
            Double latitude,
            Double longitude,
            String address,
            String district,
            String province
    ) {
    }

    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;
    private final PortalSettingsRepository portalSettingsRepository;
    private final NotificationTemplateRepository templateRepository;
    private final AuditLogRepository auditLogRepository;
    private final CandidateProfileRepository candidateProfileRepository;
    private final ApplicationRepository applicationRepository;
    private final PasswordEncoder passwordEncoder;
    private final PortalMapperService mapper;
    private final AuthService authService;
    private final MaintenanceService maintenanceService;

    @GetMapping("/users")
    public ResponseEntity<List<SystemUserDto>> users() {
        return ResponseEntity.ok(userRepository.findAll().stream().map(mapper::toSystemUserDto).toList());
    }

    @PostMapping("/users")
    @Transactional
    public ResponseEntity<SystemUserDto> createUser(
            @RequestBody CreateUserRequest req,
            Authentication authentication
    ) {
        UserEntity actor = requireAdmin(authentication);
        String cleanEmail = req.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(cleanEmail)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already registered");
        }

        String rawPassword = (req.password() != null && !req.password().isBlank())
                ? req.password()
                : "password123";

        UserEntity saved = userRepository.save(UserEntity.builder()
                .name(req.name().trim())
                .email(cleanEmail)
                .passwordHash(passwordEncoder.encode(rawPassword))
                .role(UserRole.valueOf(req.role().trim().toUpperCase()))
                .department(req.department() != null && !req.department().isBlank()
                        ? req.department().trim()
                        : "Head Office")
                .status(req.status() != null && !req.status().isBlank() ? req.status() : "Active")
                .lastActive(LocalDateTime.now())
                .build());

        mapper.appendAudit(
                actor.getName(),
                actor.getRole().name(),
                "Provisioned User Account",
                saved.getEmail() + " (" + saved.getRole() + ")",
                "SECURITY",
                "INFO",
                "Created account in department " + saved.getDepartment() + "."
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(mapper.toSystemUserDto(saved));
    }

    @PutMapping("/users/{id}")
    @Transactional
    public ResponseEntity<SystemUserDto> updateUser(
            @PathVariable Long id,
            @RequestBody UpdateUserRequest req,
            Authentication authentication
    ) {
        UserEntity actor = requireAdmin(authentication);
        UserEntity target = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        if (req.name() != null && !req.name().isBlank()) target.setName(req.name().trim());
        if (req.role() != null && !req.role().isBlank()) target.setRole(UserRole.valueOf(req.role().trim().toUpperCase()));
        if (req.department() != null && !req.department().isBlank()) target.setDepartment(req.department().trim());
        if (req.status() != null && !req.status().isBlank()) target.setStatus(req.status().trim());

        UserEntity saved = userRepository.save(target);
        mapper.appendAudit(
                actor.getName(),
                actor.getRole().name(),
                "Updated User Role/Status",
                saved.getEmail(),
                "SECURITY",
                "Suspended".equalsIgnoreCase(saved.getStatus()) ? "WARNING" : "INFO",
                "Role: " + saved.getRole() + ", Status: " + saved.getStatus()
        );

        return ResponseEntity.ok(mapper.toSystemUserDto(saved));
    }

    @PostMapping("/users/{id}/send-password-reset")
    @Transactional
    public ResponseEntity<SendPasswordResetOtpResponse> sendUserPasswordReset(
            @PathVariable Long id,
            Authentication authentication
    ) {
        UserEntity actor = requireAdmin(authentication);
        UserEntity target = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        SendPasswordResetOtpResponse response = authService.dispatchAdminPasswordResetOtp(target);

        mapper.appendAudit(
                actor.getName(),
                actor.getRole().name(),
                "Sent Password Reset Code",
                target.getEmail(),
                "SECURITY",
                "INFO",
                "Administrator dispatched a 6-digit password reset OTP via email."
        );

        return ResponseEntity.ok(response);
    }

    @PostMapping("/departments")
    @Transactional
    public ResponseEntity<DepartmentDto> createDepartment(
            @RequestBody DepartmentDto req,
            Authentication authentication
    ) {
        UserEntity actor = requireAdmin(authentication);
        DepartmentEntity saved = departmentRepository.save(DepartmentEntity.builder()
                .code(req.code().trim().toUpperCase())
                .name(req.name().trim())
                .headOfDivision(req.headOfDivision().trim())
                .assignedHrCoordinator(req.assignedHrCoordinator())
                .location(req.location().trim())
                .status(req.status() != null ? req.status() : "Active")
                .build());

        mapper.appendAudit(
                actor.getName(),
                actor.getRole().name(),
                "Created Division",
                saved.getCode() + " (" + saved.getName() + ")",
                "SETTINGS",
                "INFO",
                "Added new division."
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(mapper.toDepartmentDto(saved));
    }

    @PutMapping("/departments/{id}")
    @Transactional
    public ResponseEntity<DepartmentDto> updateDepartment(
            @PathVariable Long id,
            @RequestBody DepartmentDto req,
            Authentication authentication
    ) {
        UserEntity actor = requireAdmin(authentication);
        DepartmentEntity dept = departmentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Department not found"));

        dept.setCode(req.code().trim().toUpperCase());
        dept.setName(req.name().trim());
        dept.setHeadOfDivision(req.headOfDivision().trim());
        dept.setAssignedHrCoordinator(req.assignedHrCoordinator());
        dept.setLocation(req.location().trim());
        dept.setStatus(req.status());

        DepartmentEntity saved = departmentRepository.save(dept);
        mapper.appendAudit(
                actor.getName(),
                actor.getRole().name(),
                "Updated Division",
                saved.getCode() + " (" + saved.getName() + ")",
                "SETTINGS",
                "INFO",
                "Status: " + saved.getStatus()
        );

        return ResponseEntity.ok(mapper.toDepartmentDto(saved));
    }

    @DeleteMapping("/departments/{id}")
    @Transactional
    public ResponseEntity<Map<String, String>> deleteDepartment(
            @PathVariable Long id,
            Authentication authentication
    ) {
        UserEntity actor = requireAdmin(authentication);
        departmentRepository.findById(id).ifPresent(d -> {
            departmentRepository.delete(d);
            mapper.appendAudit(
                    actor.getName(),
                    actor.getRole().name(),
                    "Removed Division",
                    d.getCode() + " (" + d.getName() + ")",
                    "SETTINGS",
                    "WARNING",
                    "Deleted division record."
            );
        });
        return ResponseEntity.ok(Map.of("message", "Deleted"));
    }

    @PutMapping("/settings")
    @Transactional
    public ResponseEntity<PortalSettingsDto> updateSettings(
            @RequestBody PortalSettingsDto req,
            Authentication authentication
    ) {
        UserEntity actor = requireAdmin(authentication);
        PortalSettingsEntity entity = portalSettingsRepository.findById(1L)
                .orElse(PortalSettingsEntity.builder().id(1L).build());

        entity.setRecruitmentCycle(req.recruitmentCycle());
        entity.setMaxUploadSizeMb(req.maxUploadSizeMb());
        entity.setAllowedFileTypes(req.allowedFileTypes());
        entity.setSessionTimeoutMinutes(req.sessionTimeoutMinutes());
        entity.setAllowApplicantRegistration(req.allowApplicantRegistration());
        entity.setRequireJpCertificationNotice(req.requireJpCertificationNotice());
        entity.setAutomatedCandidateAlerts(req.automatedCandidateAlerts());
        entity.setMaintenanceMode(req.maintenanceMode());
        entity.setAnnouncementBanner(req.announcementBanner());

        PortalSettingsEntity saved = portalSettingsRepository.save(entity);
        maintenanceService.syncFromLegacySettingsToggle(saved, actor.getName());
        mapper.appendAudit(
                actor.getName(),
                actor.getRole().name(),
                "Updated Portal Settings",
                "Cycle " + saved.getRecruitmentCycle(),
                "SETTINGS",
                saved.getMaintenanceMode() ? "WARNING" : "INFO",
                "Maintenance: " + saved.getMaintenanceMode() + ", Max upload: " + saved.getMaxUploadSizeMb() + " MB"
        );

        return ResponseEntity.ok(mapper.toPortalSettingsDto(saved));
    }

    @PutMapping("/templates/{id}")
    @Transactional
    public ResponseEntity<NotificationTemplateDto> updateTemplate(
            @PathVariable Long id,
            @RequestBody NotificationTemplateDto req,
            Authentication authentication
    ) {
        UserEntity actor = requireAdmin(authentication);
        NotificationTemplateEntity tpl = templateRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Template not found"));

        tpl.setTitle(req.title());
        tpl.setTriggerStatus(req.triggerStatus());
        tpl.setEmailEnabled(req.emailEnabled());
        tpl.setSmsEnabled(req.smsEnabled());
        tpl.setPortalEnabled(req.portalEnabled());
        tpl.setSubject(req.subject());
        tpl.setBody(req.body());
        tpl.setFooterDisclaimer(req.footerDisclaimer());

        NotificationTemplateEntity saved = templateRepository.save(tpl);
        mapper.appendAudit(
                actor.getName(),
                actor.getRole().name(),
                "Updated Notification Template",
                saved.getEventKey(),
                "SETTINGS",
                "INFO",
                "Updated template " + saved.getTitle()
        );

        return ResponseEntity.ok(mapper.toTemplateDto(saved));
    }

    @PostMapping("/audit-logs")
    @Transactional
    public ResponseEntity<AuditLogDto> appendLog(@RequestBody CreateAuditLogRequest req) {
        AuditLogEntity saved = auditLogRepository.save(AuditLogEntity.builder()
                .actorName(req.actorName())
                .actorRole(req.actorRole())
                .action(req.action())
                .target(req.target())
                .category(req.category())
                .severity(req.severity())
                .details(req.details())
                .build());
        return ResponseEntity.status(HttpStatus.CREATED).body(mapper.toAuditLogDto(saved));
    }

    @GetMapping("/audit-logs/{id}/applicant-location")
    @Transactional(readOnly = true)
    public ResponseEntity<ApplicantLocationResponse> getAuditApplicantLocation(
            @PathVariable Long id,
            Authentication authentication
    ) {
        requireAdmin(authentication);
        AuditLogEntity auditLog = auditLogRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Audit log entry not found"));

        Optional<UserEntity> applicantOpt = resolveApplicantForAuditLog(auditLog);
        if (applicantOpt.isEmpty() || applicantOpt.get().getRole() != UserRole.APPLICANT) {
            return ResponseEntity.ok(new ApplicantLocationResponse(false, null, null, null, null, null, null, null));
        }

        UserEntity applicant = applicantOpt.get();
        Optional<CandidateProfileEntity> profileOpt = candidateProfileRepository.findByUserId(applicant.getId());
        if (profileOpt.isEmpty()) {
            return ResponseEntity.ok(new ApplicantLocationResponse(false, null, null, null, null, null, null, null));
        }

        CandidateProfileEntity profile = profileOpt.get();
        if (profile.getLatitude() == null || profile.getLongitude() == null) {
            return ResponseEntity.ok(new ApplicantLocationResponse(false, null, null, null, null, null, null, null));
        }

        return ResponseEntity.ok(new ApplicantLocationResponse(
                true,
                applicant.getName(),
                applicant.getEmail(),
                profile.getLatitude(),
                profile.getLongitude(),
                profile.getAddress(),
                profile.getDistrict(),
                profile.getProvince()
        ));
    }

    private Optional<UserEntity> resolveApplicantForAuditLog(AuditLogEntity log) {
        if (log.getTarget() != null) {
            Matcher refMatcher = APP_REF_PATTERN.matcher(log.getTarget());
            if (refMatcher.find()) {
                Optional<ApplicationEntity> appOpt =
                        applicationRepository.findFirstByReferenceNoIgnoreCase(refMatcher.group(1));
                if (appOpt.isPresent()) {
                    ApplicationEntity app = appOpt.get();
                    if (app.getApplicantUser() != null) {
                        return Optional.of(app.getApplicantUser());
                    }
                    if (app.getCandidateEmail() != null) {
                        return userRepository.findByEmailIgnoreCase(app.getCandidateEmail());
                    }
                }
            }

            Matcher targetEmailMatcher = EMAIL_PATTERN.matcher(log.getTarget());
            if (targetEmailMatcher.find()) {
                Optional<UserEntity> byTargetEmail =
                        userRepository.findByEmailIgnoreCase(targetEmailMatcher.group());
                if (byTargetEmail.isPresent()) {
                    return byTargetEmail;
                }
            }
        }

        if ("APPLICANT".equalsIgnoreCase(log.getActorRole())) {
            if (log.getDetails() != null) {
                Matcher detailsEmailMatcher = EMAIL_PATTERN.matcher(log.getDetails());
                if (detailsEmailMatcher.find()) {
                    Optional<UserEntity> byDetailsEmail =
                            userRepository.findByEmailIgnoreCase(detailsEmailMatcher.group());
                    if (byDetailsEmail.isPresent()) {
                        return byDetailsEmail;
                    }
                }
            }
            if (log.getActorName() != null && !log.getActorName().isBlank()) {
                return userRepository.findFirstByNameIgnoreCase(log.getActorName().trim());
            }
        }

        return Optional.empty();
    }

    private UserEntity requireAdmin(Authentication auth) {
        UserEntity user = userRepository.findByEmailIgnoreCase(auth.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
        if (user.getRole() != UserRole.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Administrator permission required");
        }
        return user;
    }
}
