package lk.ceb.jobportal.service;

import jakarta.mail.Multipart;
import jakarta.mail.internet.MimeMessage;
import lk.ceb.jobportal.entity.NotificationTemplateEntity;
import lk.ceb.jobportal.repository.NotificationTemplateRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.BeansException;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.test.util.ReflectionTestUtils;

import java.io.ByteArrayOutputStream;
import java.lang.reflect.Proxy;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;

class EmailServiceTest {

    private static class CapturingMailSender extends JavaMailSenderImpl {
        final List<MimeMessage> sent = new ArrayList<>();

        @Override
        public void send(MimeMessage mimeMessage) {
            sent.add(mimeMessage);
        }
    }

    private EmailService createService(JavaMailSender mailSender, Optional<NotificationTemplateEntity> template) {
        ObjectProvider<JavaMailSender> provider = new ObjectProvider<>() {
            @Override
            public JavaMailSender getObject() throws BeansException {
                return mailSender;
            }

            @Override
            public JavaMailSender getObject(Object... args) throws BeansException {
                return mailSender;
            }

            @Override
            public JavaMailSender getIfAvailable() throws BeansException {
                return mailSender;
            }

            @Override
            public JavaMailSender getIfUnique() throws BeansException {
                return mailSender;
            }
        };

        NotificationTemplateRepository repo = (NotificationTemplateRepository) Proxy.newProxyInstance(
                NotificationTemplateRepository.class.getClassLoader(),
                new Class<?>[]{NotificationTemplateRepository.class},
                (proxy, method, args) -> {
                    if ("findByEventKey".equals(method.getName())) {
                        return template;
                    }
                    return null;
                }
        );

        EmailService service = new EmailService(provider, repo);
        ReflectionTestUtils.setField(service, "mailEnabled", true);
        ReflectionTestUtils.setField(service, "smtpUsername", "edl.test@gmail.com");
        ReflectionTestUtils.setField(service, "smtpPassword", "app-password");
        ReflectionTestUtils.setField(service, "senderName", "EDL Job Portal");
        return service;
    }

    @Test
    void registrationOtpEmailEmbedsThunderboltLogoInline() throws Exception {
        CapturingMailSender mailSender = new CapturingMailSender();
        EmailService service = createService(mailSender, Optional.empty());

        service.sendRegistrationOtpEmail("candidate@example.com", "482910", 10);

        assertThat(mailSender.sent).hasSize(1);
        MimeMessage mime = mailSender.sent.get(0);
        ByteArrayOutputStream rawOut = new ByteArrayOutputStream();
        mime.writeTo(rawOut);
        String rawMime = rawOut.toString(StandardCharsets.UTF_8);

        assertThat(rawMime).contains("multipart/related");
        assertThat(rawMime).contains("cid:edl-logo");
        assertThat(rawMime).contains("Content-ID: <edl-logo>");
        assertThat(rawMime).contains("image/png");
        assertThat(rawMime).contains("482910");
        assertThat(mime.getContent()).isInstanceOf(Multipart.class);
    }

    @Test
    void boardApprovalEmailEmbedsThunderboltLogoInline() throws Exception {
        CapturingMailSender mailSender = new CapturingMailSender();
        NotificationTemplateEntity template = NotificationTemplateEntity.builder()
                .eventKey("BOARD_APPROVED")
                .emailEnabled(true)
                .subject("Approved {{referenceNo}}")
                .body("Hello {{candidateName}}, approved for {{jobTitle}}.")
                .footerDisclaimer("EDL Directorate")
                .build();

        EmailService service = createService(mailSender, Optional.of(template));
        service.sendBoardApprovalEmail(new EmailService.BoardApprovalEmailPayload(
                "candidate@example.com",
                "Kasun Perera",
                "EDL-2026-001",
                "Electrical Engineer",
                "Distribution Division 1",
                "2026-12-19",
                "Approved unanimously."
        ));

        assertThat(mailSender.sent).hasSize(1);
        MimeMessage mime = mailSender.sent.get(0);
        ByteArrayOutputStream rawOut = new ByteArrayOutputStream();
        mime.writeTo(rawOut);
        String rawMime = rawOut.toString(StandardCharsets.UTF_8);

        assertThat(rawMime).contains("multipart/related");
        assertThat(rawMime).contains("cid:edl-logo");
        assertThat(rawMime).contains("Content-ID: <edl-logo>");
        assertThat(rawMime).contains("EDL-2026-001");
        assertThat(rawMime).contains("Kasun Perera");
        assertThat(mime.getContent()).isInstanceOf(Multipart.class);
    }

    @Test
    void brevoHttpsFallbackSendsJsonOverHttpsWithPublicLogo() throws Exception {
        CapturingMailSender mailSender = new CapturingMailSender();
        ObjectProvider<JavaMailSender> provider = new ObjectProvider<>() {
            @Override
            public JavaMailSender getObject() {
                return mailSender;
            }

            @Override
            public JavaMailSender getObject(Object... args) {
                return mailSender;
            }

            @Override
            public JavaMailSender getIfAvailable() {
                return mailSender;
            }

            @Override
            public JavaMailSender getIfUnique() {
                return mailSender;
            }
        };
        NotificationTemplateRepository repo = (NotificationTemplateRepository) Proxy.newProxyInstance(
                NotificationTemplateRepository.class.getClassLoader(),
                new Class<?>[]{NotificationTemplateRepository.class},
                (proxy, method, args) -> Optional.empty()
        );

        List<String> captured = new ArrayList<>();
        EmailService service = new EmailService(provider, repo, (endpoint, apiKey, jsonBody) -> {
            captured.add(endpoint + "|" + apiKey + "|" + jsonBody);
            return new EmailService.HttpResponseData(201, "{\"messageId\":\"<test>\"}");
        });
        ReflectionTestUtils.setField(service, "mailEnabled", true);
        ReflectionTestUtils.setField(service, "customFromAddress", "charunidik428@gmail.com");
        ReflectionTestUtils.setField(service, "senderName", "EDL Job Portal");
        ReflectionTestUtils.setField(service, "publicLogoUrl", "https://edl-job-portal-tawny.vercel.app/push-icon.png");
        ReflectionTestUtils.setField(service, "brevoApiKey", "xkeysib-test-123");
        ReflectionTestUtils.setField(service, "brevoEndpoint", "https://api.brevo.com/v3/smtp/email");

        service.sendRegistrationOtpEmail("applicant@example.com", "931204", 10);

        assertThat(mailSender.sent).isEmpty();
        assertThat(captured).hasSize(1);
        assertThat(captured.get(0)).contains("https://api.brevo.com/v3/smtp/email");
        assertThat(captured.get(0)).contains("xkeysib-test-123");
        assertThat(captured.get(0)).contains("applicant@example.com");
        assertThat(captured.get(0)).contains("931204");
        assertThat(captured.get(0)).contains("https://edl-job-portal-tawny.vercel.app/push-icon.png");
    }
}
