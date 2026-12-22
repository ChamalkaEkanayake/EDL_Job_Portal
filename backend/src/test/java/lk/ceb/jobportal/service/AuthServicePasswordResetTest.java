package lk.ceb.jobportal.service;

import jakarta.mail.internet.MimeMessage;
import lk.ceb.jobportal.dto.AuthDtos.*;
import lk.ceb.jobportal.entity.AuditLogEntity;
import lk.ceb.jobportal.entity.PasswordResetOtpEntity;
import lk.ceb.jobportal.entity.UserEntity;
import lk.ceb.jobportal.entity.UserRole;
import lk.ceb.jobportal.repository.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.BeansException;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.http.HttpStatus;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import java.io.ByteArrayOutputStream;
import java.lang.reflect.Proxy;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicReference;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class AuthServicePasswordResetTest {

    private static class CapturingMailSender extends JavaMailSenderImpl {
        final List<MimeMessage> sent = new ArrayList<>();

        @Override
        public void send(MimeMessage mimeMessage) {
            sent.add(mimeMessage);
        }
    }

    private EmailService createEmailService(CapturingMailSender sender) {
        ObjectProvider<JavaMailSender> provider = new ObjectProvider<>() {
            @Override
            public JavaMailSender getObject() throws BeansException {
                return sender;
            }

            @Override
            public JavaMailSender getObject(Object... args) throws BeansException {
                return sender;
            }

            @Override
            public JavaMailSender getIfAvailable() throws BeansException {
                return sender;
            }

            @Override
            public JavaMailSender getIfUnique() throws BeansException {
                return sender;
            }
        };
        NotificationTemplateRepository tplRepo = (NotificationTemplateRepository) Proxy.newProxyInstance(
                NotificationTemplateRepository.class.getClassLoader(),
                new Class<?>[]{NotificationTemplateRepository.class},
                (p, m, a) -> Optional.empty()
        );
        EmailService emailService = new EmailService(provider, tplRepo);
        ReflectionTestUtils.setField(emailService, "mailEnabled", true);
        ReflectionTestUtils.setField(emailService, "smtpUsername", "edl.test@gmail.com");
        ReflectionTestUtils.setField(emailService, "smtpPassword", "app-password");
        ReflectionTestUtils.setField(emailService, "senderName", "EDL Job Portal");
        return emailService;
    }

    @Test
    void fullForgotPasswordOtpFlowResetsUserPasswordAndLogsAudit() throws Exception {
        PasswordEncoder encoder = new BCryptPasswordEncoder();
        AtomicReference<UserEntity> storedUser = new AtomicReference<>(UserEntity.builder()
                .id(10L)
                .name("Kasun Perera")
                .email("kasun@example.com")
                .passwordHash(encoder.encode("oldPassword123"))
                .role(UserRole.APPLICANT)
                .status("Active")
                .build());
        AtomicReference<PasswordResetOtpEntity> otpStore = new AtomicReference<>();
        List<AuditLogEntity> audits = new ArrayList<>();

        UserRepository userRepo = (UserRepository) Proxy.newProxyInstance(
                UserRepository.class.getClassLoader(),
                new Class<?>[]{UserRepository.class},
                (p, m, a) -> switch (m.getName()) {
                    case "findByEmailIgnoreCase" -> {
                        UserEntity u = storedUser.get();
                        yield (u != null && u.getEmail().equalsIgnoreCase((String) a[0]))
                                ? Optional.of(u)
                                : Optional.empty();
                    }
                    case "save" -> {
                        UserEntity u = (UserEntity) a[0];
                        storedUser.set(u);
                        yield u;
                    }
                    default -> null;
                }
        );

        PasswordResetOtpRepository otpRepo = (PasswordResetOtpRepository) Proxy.newProxyInstance(
                PasswordResetOtpRepository.class.getClassLoader(),
                new Class<?>[]{PasswordResetOtpRepository.class},
                (p, m, a) -> switch (m.getName()) {
                    case "findByEmailIgnoreCase" -> {
                        PasswordResetOtpEntity r = otpStore.get();
                        yield (r != null && r.getEmail().equalsIgnoreCase((String) a[0]))
                                ? Optional.of(r)
                                : Optional.empty();
                    }
                    case "save" -> {
                        PasswordResetOtpEntity r = (PasswordResetOtpEntity) a[0];
                        otpStore.set(r);
                        yield r;
                    }
                    case "deleteByEmailIgnoreCase" -> {
                        otpStore.set(null);
                        yield null;
                    }
                    default -> null;
                }
        );

        AuditLogRepository auditRepo = (AuditLogRepository) Proxy.newProxyInstance(
                AuditLogRepository.class.getClassLoader(),
                new Class<?>[]{AuditLogRepository.class},
                (p, m, a) -> {
                    if ("save".equals(m.getName())) {
                        AuditLogEntity entry = (AuditLogEntity) a[0];
                        audits.add(entry);
                        return entry;
                    }
                    return null;
                }
        );

        CapturingMailSender mailSender = new CapturingMailSender();
        AuthService authService = new AuthService(
                userRepo,
                null,
                null,
                otpRepo,
                null,
                auditRepo,
                encoder,
                null,
                null,
                createEmailService(mailSender)
        );

        assertThatThrownBy(() -> authService.sendPasswordResetOtp(new SendPasswordResetOtpRequest("unknown@example.com")))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));

        SendPasswordResetOtpResponse sendRes =
                authService.sendPasswordResetOtp(new SendPasswordResetOtpRequest("kasun@example.com"));
        assertThat(sendRes.email()).isEqualTo("kasun@example.com");
        assertThat(mailSender.sent).hasSize(1);

        MimeMessage sentMime = mailSender.sent.get(0);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        sentMime.writeTo(out);
        String rawMime = out.toString(StandardCharsets.UTF_8);
        assertThat(rawMime).contains("cid:edl-logo");
        Matcher codeMatcher = Pattern.compile("Password Reset Code:\\s*(\\d{6})").matcher(sentMime.getSubject());
        assertThat(codeMatcher.find()).isTrue();
        String otpCode = codeMatcher.group(1);

        assertThatThrownBy(() -> authService.verifyPasswordResetOtp(new VerifyPasswordResetOtpRequest("kasun@example.com", "000000")))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST));
        assertThat(otpStore.get().getAttempts()).isEqualTo(1);

        VerifyPasswordResetOtpResponse verifyRes =
                authService.verifyPasswordResetOtp(new VerifyPasswordResetOtpRequest("kasun@example.com", otpCode));
        assertThat(verifyRes.verified()).isTrue();
        assertThat(verifyRes.resetToken()).isNotBlank();

        authService.resetPassword(
                new ResetPasswordRequest("kasun@example.com", verifyRes.resetToken(), "newStrongPass99"),
                "127.0.0.1"
        );

        assertThat(encoder.matches("newStrongPass99", storedUser.get().getPasswordHash())).isTrue();
        assertThat(otpStore.get()).isNull();
        assertThat(audits).hasSize(1);
        assertThat(audits.get(0).getAction()).isEqualTo("Reset Password via Email OTP");

        SendPasswordResetOtpResponse adminRes = authService.dispatchAdminPasswordResetOtp(storedUser.get());
        assertThat(adminRes.email()).isEqualTo("kasun@example.com");
        assertThat(mailSender.sent).hasSize(2);

        UserEntity suspended = UserEntity.builder()
                .id(11L)
                .name("Suspended User")
                .email("suspended@example.com")
                .status("Suspended")
                .build();
        assertThatThrownBy(() -> authService.dispatchAdminPasswordResetOtp(suspended))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN));
    }
}
