package lk.ceb.jobportal.service;

import lk.ceb.jobportal.dto.AuthDtos.*;
import lk.ceb.jobportal.entity.AuditLogEntity;
import lk.ceb.jobportal.entity.CandidateProfileEntity;
import lk.ceb.jobportal.entity.CandidateVaultDocumentEntity;
import lk.ceb.jobportal.entity.PortalSettingsEntity;
import lk.ceb.jobportal.entity.UserEntity;
import lk.ceb.jobportal.entity.UserRole;
import lk.ceb.jobportal.repository.AuditLogRepository;
import lk.ceb.jobportal.repository.CandidateProfileRepository;
import lk.ceb.jobportal.repository.PortalSettingsRepository;
import lk.ceb.jobportal.repository.UserRepository;
import lk.ceb.jobportal.security.CustomUserDetailsService;
import lk.ceb.jobportal.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final CandidateProfileRepository candidateProfileRepository;
    private final PortalSettingsRepository portalSettingsRepository;
    private final AuditLogRepository auditLogRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final CustomUserDetailsService userDetailsService;

    @Transactional
    public AuthResponse login(LoginRequest request, String clientIp) {
        String cleanEmail = request.email().trim().toLowerCase();

        UserEntity user = userRepository.findByEmailIgnoreCase(cleanEmail)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Invalid email or password"
                ));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            auditLogRepository.save(AuditLogEntity.builder()
                    .actorName(user.getName())
                    .actorRole(user.getRole().name())
                    .action("Failed Login Attempt")
                    .target(user.getEmail())
                    .category("AUTH")
                    .severity("WARNING")
                    .ipAddress(clientIp)
                    .details("Incorrect password supplied.")
                    .build());

            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        }

        if ("Suspended".equalsIgnoreCase(user.getStatus())) {
            auditLogRepository.save(AuditLogEntity.builder()
                    .actorName(user.getName())
                    .actorRole(user.getRole().name())
                    .action("Blocked Login for Suspended Account")
                    .target(user.getEmail())
                    .category("AUTH")
                    .severity("WARNING")
                    .ipAddress(clientIp)
                    .details("Sign-in rejected because account is suspended by System Admin.")
                    .build());

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Your account has been suspended by a System Administrator. Please contact CEB Helpdesk (1987)."
            );
        }

        PortalSettingsEntity settings = portalSettingsRepository.findById(1L).orElse(null);
        if (settings != null && Boolean.TRUE.equals(settings.getMaintenanceMode())
                && user.getRole() != UserRole.ADMIN) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "The CEB Job Portal is currently in Maintenance Mode. Only System Administrators can sign in right now."
            );
        }

        user.setLastActive(LocalDateTime.now());
        userRepository.save(user);

        UserDetails userDetails = userDetailsService.loadUserByUsername(user.getEmail());
        String token = jwtService.generateToken(userDetails, Map.of(
                "role", user.getRole().name(),
                "userId", user.getId()
        ));

        return new AuthResponse(token, toDto(user));
    }

    @Transactional
    public AuthResponse register(RegisterRequest request, String clientIp) {
        PortalSettingsEntity settings = portalSettingsRepository.findById(1L).orElse(null);
        if (settings != null && Boolean.TRUE.equals(settings.getMaintenanceMode())) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "The CEB Job Portal is currently undergoing scheduled maintenance."
            );
        }
        if (settings != null && Boolean.FALSE.equals(settings.getAllowApplicantRegistration())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "External applicant registration is currently closed by the System Administrator."
            );
        }

        String cleanEmail = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(cleanEmail)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "An account with this email already exists. Please sign in instead."
            );
        }

        UserEntity savedUser = userRepository.save(UserEntity.builder()
                .name(request.fullName().trim())
                .email(cleanEmail)
                .passwordHash(passwordEncoder.encode(request.password()))
                .role(UserRole.APPLICANT)
                .department("External Candidate")
                .status("Active")
                .lastActive(LocalDateTime.now())
                .build());

        CandidateProfileEntity profile = CandidateProfileEntity.builder()
                .user(savedUser)
                .nic(request.nic().trim())
                .phone(request.phone().trim())
                .gender("Prefer not to say")
                .address("")
                .district("")
                .province("Western Province")
                .bio("")
                .build();
        profile.getDocuments().addAll(List.of(
                CandidateVaultDocumentEntity.builder().profile(profile).slotKey("CV").label("Curriculum Vitae (CV / Resume)").required(true).build(),
                CandidateVaultDocumentEntity.builder().profile(profile).slotKey("NIC").label("National Identity Card (NIC Copy)").required(true).build(),
                CandidateVaultDocumentEntity.builder().profile(profile).slotKey("DEGREE").label("Degree / Academic Certificate (JP Certified)").required(true).build(),
                CandidateVaultDocumentEntity.builder().profile(profile).slotKey("EXPERIENCE").label("Service / Experience Letters").required(false).build(),
                CandidateVaultDocumentEntity.builder().profile(profile).slotKey("BIRTH").label("Birth Certificate").required(false).build()
        ));
        candidateProfileRepository.save(profile);

        auditLogRepository.save(AuditLogEntity.builder()
                .actorName(savedUser.getName())
                .actorRole(UserRole.APPLICANT.name())
                .action("Registered New Applicant Account")
                .target(savedUser.getEmail())
                .category("AUTH")
                .severity("INFO")
                .ipAddress(clientIp)
                .details("Self-registered candidate profile (NIC: " + request.nic().trim() + ").")
                .build());

        UserDetails userDetails = userDetailsService.loadUserByUsername(savedUser.getEmail());
        String token = jwtService.generateToken(userDetails, Map.of(
                "role", savedUser.getRole().name(),
                "userId", savedUser.getId()
        ));

        return new AuthResponse(token, toDto(savedUser));
    }

    public UserSummaryDto getCurrentUserSummary(String email) {
        UserEntity user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        return toDto(user);
    }

    private UserSummaryDto toDto(UserEntity user) {
        return new UserSummaryDto(
                String.valueOf(user.getId()),
                user.getName(),
                user.getEmail(),
                user.getRole(),
                user.getDepartment(),
                user.getAvatarUrl()
        );
    }
}
