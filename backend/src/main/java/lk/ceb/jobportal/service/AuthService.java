package lk.ceb.jobportal.service;

import lk.ceb.jobportal.dto.AuthDtos.*;
import lk.ceb.jobportal.entity.AuditLogEntity;
import lk.ceb.jobportal.entity.CandidateProfileEntity;
import lk.ceb.jobportal.entity.CandidateVaultDocumentEntity;
import lk.ceb.jobportal.entity.EmailVerificationOtpEntity;
import lk.ceb.jobportal.entity.PasswordResetOtpEntity;
import lk.ceb.jobportal.entity.PortalSettingsEntity;
import lk.ceb.jobportal.entity.UserEntity;
import lk.ceb.jobportal.entity.UserRole;
import lk.ceb.jobportal.repository.AuditLogRepository;
import lk.ceb.jobportal.repository.CandidateProfileRepository;
import lk.ceb.jobportal.repository.EmailVerificationOtpRepository;
import lk.ceb.jobportal.repository.PasswordResetOtpRepository;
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

import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuthService {

    private static final int OTP_EXPIRY_MINUTES = 10;
    private static final int OTP_RESEND_COOLDOWN_SECONDS = 30;
    private static final int MAX_OTP_ATTEMPTS = 5;
    private static final SecureRandom OTP_RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final CandidateProfileRepository candidateProfileRepository;
    private final EmailVerificationOtpRepository otpRepository;
    private final PasswordResetOtpRepository passwordResetOtpRepository;
    private final PortalSettingsRepository portalSettingsRepository;
    private final AuditLogRepository auditLogRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final CustomUserDetailsService userDetailsService;
    private final EmailService emailService;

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
    public SendRegistrationOtpResponse sendRegistrationOtp(SendRegistrationOtpRequest request) {
        ensureRegistrationOpen();

        String cleanEmail = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(cleanEmail)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "An account with this email already exists. Please sign in instead."
            );
        }

        LocalDateTime now = LocalDateTime.now();
        EmailVerificationOtpEntity existing = otpRepository.findByEmailIgnoreCase(cleanEmail).orElse(null);
        if (existing != null && existing.getLastSentAt() != null) {
            long secondsSinceLast = Duration.between(existing.getLastSentAt(), now).getSeconds();
            if (secondsSinceLast < OTP_RESEND_COOLDOWN_SECONDS) {
                long remaining = OTP_RESEND_COOLDOWN_SECONDS - Math.max(0, secondsSinceLast);
                throw new ResponseStatusException(
                        HttpStatus.TOO_MANY_REQUESTS,
                        "Please wait " + remaining + " second(s) before requesting a new verification code."
                );
            }
        }

        String otp = String.format("%06d", OTP_RANDOM.nextInt(1_000_000));
        EmailVerificationOtpEntity record = existing != null ? existing : new EmailVerificationOtpEntity();
        record.setEmail(cleanEmail);
        record.setOtpHash(passwordEncoder.encode(otp));
        record.setExpiresAt(now.plusMinutes(OTP_EXPIRY_MINUTES));
        record.setAttempts(0);
        record.setVerified(false);
        record.setVerificationToken(null);
        record.setLastSentAt(now);
        otpRepository.save(record);

        emailService.sendRegistrationOtpEmail(cleanEmail, otp, OTP_EXPIRY_MINUTES);

        return new SendRegistrationOtpResponse(
                cleanEmail,
                OTP_EXPIRY_MINUTES * 60,
                OTP_RESEND_COOLDOWN_SECONDS,
                "A 6-digit verification code has been sent to " + cleanEmail + "."
        );
    }

    @Transactional(noRollbackFor = ResponseStatusException.class)
    public VerifyRegistrationOtpResponse verifyRegistrationOtp(VerifyRegistrationOtpRequest request) {
        ensureRegistrationOpen();

        String cleanEmail = request.email().trim().toLowerCase();
        EmailVerificationOtpEntity record = otpRepository.findByEmailIgnoreCase(cleanEmail)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Please request a 6-digit verification code for this email first."
                ));

        LocalDateTime now = LocalDateTime.now();
        if (record.getExpiresAt().isBefore(now)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "This verification code has expired. Please request a new code."
            );
        }

        if (record.getAttempts() >= MAX_OTP_ATTEMPTS) {
            throw new ResponseStatusException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "Too many incorrect attempts. Please request a new verification code."
            );
        }

        if (!passwordEncoder.matches(request.otp().trim(), record.getOtpHash())) {
            int nextAttempts = record.getAttempts() + 1;
            record.setAttempts(nextAttempts);
            otpRepository.save(record);

            int remaining = MAX_OTP_ATTEMPTS - nextAttempts;
            String msg = remaining > 0
                    ? "Incorrect verification code. " + remaining + " attempt(s) remaining."
                    : "Too many incorrect attempts. Please request a new verification code.";
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, msg);
        }

        String token = UUID.randomUUID().toString();
        record.setVerified(true);
        record.setVerificationToken(token);
        record.setExpiresAt(now.plusMinutes(30));
        otpRepository.save(record);

        return new VerifyRegistrationOtpResponse(
                true,
                token,
                "Email verified successfully. You can now complete your account details."
        );
    }

    @Transactional
    public AuthResponse register(RegisterRequest request, String clientIp) {
        ensureRegistrationOpen();

        String cleanEmail = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(cleanEmail)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "An account with this email already exists. Please sign in instead."
            );
        }

        EmailVerificationOtpEntity otpRecord = otpRepository.findByEmailIgnoreCase(cleanEmail)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Please verify your email address with a 6-digit OTP code first."
                ));

        if (!Boolean.TRUE.equals(otpRecord.getVerified())
                || otpRecord.getVerificationToken() == null
                || !otpRecord.getVerificationToken().equals(request.verificationToken().trim())
                || otpRecord.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Your email verification session is invalid or expired. Please verify your email again."
            );
        }

        otpRepository.deleteByEmailIgnoreCase(cleanEmail);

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

    @Transactional
    public SendPasswordResetOtpResponse sendPasswordResetOtp(SendPasswordResetOtpRequest request) {
        String cleanEmail = request.email().trim().toLowerCase();
        UserEntity user = userRepository.findByEmailIgnoreCase(cleanEmail)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No EDL Job Portal account was found for that email address."
                ));

        return dispatchPasswordResetOtpForUser(user);
    }

    @Transactional
    public SendPasswordResetOtpResponse dispatchAdminPasswordResetOtp(UserEntity targetUser) {
        if (targetUser == null || targetUser.getEmail() == null || targetUser.getEmail().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Target user does not have a valid email address.");
        }
        return dispatchPasswordResetOtpForUser(targetUser);
    }

    private SendPasswordResetOtpResponse dispatchPasswordResetOtpForUser(UserEntity user) {
        String cleanEmail = user.getEmail().trim().toLowerCase();
        if ("Suspended".equalsIgnoreCase(user.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "This account has been suspended by a System Administrator."
            );
        }

        LocalDateTime now = LocalDateTime.now();
        PasswordResetOtpEntity existing = passwordResetOtpRepository.findByEmailIgnoreCase(cleanEmail).orElse(null);
        if (existing != null && existing.getLastSentAt() != null) {
            long secondsSinceLast = Duration.between(existing.getLastSentAt(), now).getSeconds();
            if (secondsSinceLast < OTP_RESEND_COOLDOWN_SECONDS) {
                long remaining = OTP_RESEND_COOLDOWN_SECONDS - Math.max(0, secondsSinceLast);
                throw new ResponseStatusException(
                        HttpStatus.TOO_MANY_REQUESTS,
                        "Please wait " + remaining + " second(s) before requesting a new reset code."
                );
            }
        }

        String otp = String.format("%06d", OTP_RANDOM.nextInt(1_000_000));
        PasswordResetOtpEntity record = existing != null ? existing : new PasswordResetOtpEntity();
        record.setEmail(cleanEmail);
        record.setOtpHash(passwordEncoder.encode(otp));
        record.setExpiresAt(now.plusMinutes(OTP_EXPIRY_MINUTES));
        record.setAttempts(0);
        record.setVerified(false);
        record.setResetToken(null);
        record.setLastSentAt(now);
        passwordResetOtpRepository.save(record);

        emailService.sendPasswordResetOtpEmail(cleanEmail, user.getName(), otp, OTP_EXPIRY_MINUTES);

        return new SendPasswordResetOtpResponse(
                cleanEmail,
                OTP_EXPIRY_MINUTES * 60,
                OTP_RESEND_COOLDOWN_SECONDS,
                "A 6-digit password reset code has been sent to " + cleanEmail + "."
        );
    }

    @Transactional(noRollbackFor = ResponseStatusException.class)
    public VerifyPasswordResetOtpResponse verifyPasswordResetOtp(VerifyPasswordResetOtpRequest request) {
        String cleanEmail = request.email().trim().toLowerCase();
        PasswordResetOtpEntity record = passwordResetOtpRepository.findByEmailIgnoreCase(cleanEmail)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Please request a 6-digit password reset code for this email first."
                ));

        LocalDateTime now = LocalDateTime.now();
        if (record.getExpiresAt().isBefore(now)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "This reset code has expired. Please request a new code."
            );
        }

        if (record.getAttempts() >= MAX_OTP_ATTEMPTS) {
            throw new ResponseStatusException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "Too many incorrect attempts. Please request a new reset code."
            );
        }

        if (!passwordEncoder.matches(request.otp().trim(), record.getOtpHash())) {
            int nextAttempts = record.getAttempts() + 1;
            record.setAttempts(nextAttempts);
            passwordResetOtpRepository.save(record);

            int remaining = MAX_OTP_ATTEMPTS - nextAttempts;
            String msg = remaining > 0
                    ? "Incorrect security code. " + remaining + " attempt(s) remaining."
                    : "Too many incorrect attempts. Please request a new reset code.";
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, msg);
        }

        String resetToken = UUID.randomUUID().toString();
        record.setVerified(true);
        record.setResetToken(resetToken);
        record.setExpiresAt(now.plusMinutes(15));
        passwordResetOtpRepository.save(record);

        return new VerifyPasswordResetOtpResponse(
                true,
                resetToken,
                "Security code verified. Please choose a new password."
        );
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest request, String clientIp) {
        String cleanEmail = request.email().trim().toLowerCase();
        UserEntity user = userRepository.findByEmailIgnoreCase(cleanEmail)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Account not found."
                ));

        PasswordResetOtpEntity record = passwordResetOtpRepository.findByEmailIgnoreCase(cleanEmail)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "No active password reset verification found. Please request a new code."
                ));

        if (!Boolean.TRUE.equals(record.getVerified())
                || record.getResetToken() == null
                || !record.getResetToken().equals(request.resetToken().trim())
                || record.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Your password reset session is invalid or expired. Please request a new code."
            );
        }

        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
        passwordResetOtpRepository.deleteByEmailIgnoreCase(cleanEmail);

        auditLogRepository.save(AuditLogEntity.builder()
                .actorName(user.getName())
                .actorRole(user.getRole().name())
                .action("Reset Password via Email OTP")
                .target(user.getEmail())
                .category("AUTH")
                .severity("INFO")
                .ipAddress(clientIp)
                .details("User completed 6-digit email OTP verification and updated account password.")
                .build());
    }

    private void ensureRegistrationOpen() {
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
