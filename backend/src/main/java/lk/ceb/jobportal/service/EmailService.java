package lk.ceb.jobportal.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PostConstruct;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import lk.ceb.jobportal.entity.NotificationTemplateEntity;
import lk.ceb.jobportal.repository.NotificationTemplateRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpStatus;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.util.HtmlUtils;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Dispatches real transactional emails (e.g. Director Board appointment approvals)
 * over Gmail SMTP using the editable templates stored in notification_templates.
 */
@Slf4j
@Service
public class EmailService {

    private static final String INLINE_LOGO_CID = "edl-logo";
    private static final ClassPathResource LOGO_RESOURCE = new ClassPathResource("edl-logo.png");

    public record BoardApprovalEmailPayload(
            String candidateEmail,
            String candidateName,
            String referenceNo,
            String jobTitle,
            String division,
            String approvedDate,
            String boardRemarks
    ) {
    }

    @FunctionalInterface
    interface BrevoHttpTransport {
        HttpResponseData postJson(String endpoint, String apiKey, String jsonBody) throws Exception;
    }

    record HttpResponseData(int statusCode, String body) {
    }

    private final ObjectProvider<JavaMailSender> mailSenderProvider;
    private final NotificationTemplateRepository templateRepository;
    private final ObjectMapper objectMapper;
    private final BrevoHttpTransport brevoTransport;

    @Value("${app.mail.enabled:true}")
    private boolean mailEnabled;

    @Value("${spring.mail.username:}")
    private String smtpUsername;

    @Value("${spring.mail.password:}")
    private String smtpPassword;

    @Value("${app.mail.from:}")
    private String customFromAddress;

    @Value("${app.mail.sender-name:EDL Job Portal}")
    private String senderName;

    @Value("${app.mail.public-logo-url:https://edl-job-portal-tawny.vercel.app/push-icon.png}")
    private String publicLogoUrl;

    @Value("${app.mail.brevo.api-key:}")
    private String brevoApiKey;

    @Value("${app.mail.brevo.endpoint:https://api.brevo.com/v3/smtp/email}")
    private String brevoEndpoint;

    @Autowired
    public EmailService(
            ObjectProvider<JavaMailSender> mailSenderProvider,
            NotificationTemplateRepository templateRepository
    ) {
        this(mailSenderProvider, templateRepository, defaultBrevoTransport());
    }

    EmailService(
            ObjectProvider<JavaMailSender> mailSenderProvider,
            NotificationTemplateRepository templateRepository,
            BrevoHttpTransport brevoTransport
    ) {
        this.mailSenderProvider = mailSenderProvider;
        this.templateRepository = templateRepository;
        this.objectMapper = new ObjectMapper();
        this.brevoTransport = brevoTransport;
    }

    private static BrevoHttpTransport defaultBrevoTransport() {
        HttpClient client = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build();
        return (endpoint, apiKey, jsonBody) -> {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(endpoint))
                    .timeout(Duration.ofSeconds(15))
                    .header("accept", "application/json")
                    .header("content-type", "application/json")
                    .header("api-key", apiKey)
                    .POST(HttpRequest.BodyPublishers.ofString(jsonBody, StandardCharsets.UTF_8))
                    .build();
            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            return new HttpResponseData(response.statusCode(), response.body());
        };
    }

    @PostConstruct
    void logMailStatus() {
        if (isBrevoConfigured()) {
            log.info("Brevo HTTPS email delivery ready (sender: {}).", resolveFromAddress());
        } else if (isSmtpConfigured()) {
            log.info("Gmail SMTP email delivery ready (sender: {}).", resolveFromAddress());
        } else {
            log.info("Email delivery not configured yet; configure BREVO_API_KEY or MAIL_USERNAME/MAIL_PASSWORD.");
        }
    }

    public boolean isConfigured() {
        return mailEnabled && (isBrevoConfigured() || isSmtpConfigured());
    }

    private boolean isBrevoConfigured() {
        return brevoApiKey != null && !brevoApiKey.isBlank()
                && !resolveFromAddress().isBlank();
    }

    private boolean isSmtpConfigured() {
        return mailSenderProvider.getIfAvailable() != null
                && smtpUsername != null && !smtpUsername.isBlank()
                && smtpPassword != null && !smtpPassword.isBlank();
    }

    @Async
    public void sendBoardApprovalEmail(BoardApprovalEmailPayload payload) {
        if (payload == null || payload.candidateEmail() == null || payload.candidateEmail().isBlank()) {
            return;
        }
        if (!isConfigured()) {
            log.info("Skipping Board Approval email for {} ({}): email delivery is not configured.",
                    payload.candidateEmail(), payload.referenceNo());
            return;
        }

        NotificationTemplateEntity template = templateRepository.findByEventKey("BOARD_APPROVED").orElse(null);
        if (template != null && Boolean.FALSE.equals(template.getEmailEnabled())) {
            log.info("BOARD_APPROVED email template is disabled by System Admin; skipping email to {}.",
                    payload.candidateEmail());
            return;
        }

        Map<String, String> vars = Map.of(
                "candidateName", safe(payload.candidateName(), "Candidate"),
                "jobTitle", safe(payload.jobTitle(), "EDL Position"),
                "division", safe(payload.division(), "Electricity Distribution Lanka"),
                "referenceNo", safe(payload.referenceNo(), "N/A"),
                "date", safe(payload.approvedDate(), LocalDate.now().toString()),
                "remark", safe(payload.boardRemarks(), "Approved by the Board of Directors")
        );

        String subjectTemplate = template != null && template.getSubject() != null
                ? template.getSubject()
                : "Appointment Approval Notice ({{referenceNo}}) — EDL Job Portal";
        String bodyTemplate = template != null && template.getBody() != null
                ? template.getBody()
                : "Dear {{candidateName}},\n\nWe are pleased to inform you that the Board of Directors has approved your selection for {{jobTitle}} ({{division}}) under reference {{referenceNo}}.\n\nPlease sign in to the EDL Job Portal to view next steps.";
        String footerTemplate = template != null && template.getFooterDisclaimer() != null
                ? template.getFooterDisclaimer()
                : "Recruitment & Selection Directorate, Electricity Distribution Lanka (EDL).";

        String subject = applyVariables(subjectTemplate, vars);
        String body = applyVariables(bodyTemplate, vars);
        String footer = applyVariables(footerTemplate, vars);

        String plainText = body
                + (vars.get("remark").isBlank() ? "" : "\n\nBoard Remarks: " + vars.get("remark"))
                + "\n\n---\n"
                + footer;
        String html = buildApprovalHtml(vars, body, footer);

        try {
            deliverEmail(payload.candidateEmail().trim(), subject, plainText, html);
            log.info("Board Approval email sent to {} (Ref: {}).", payload.candidateEmail(), payload.referenceNo());
        } catch (Exception ex) {
            log.error("Failed to send Board Approval email to {} (Ref: {}): {}",
                    payload.candidateEmail(), payload.referenceNo(), ex.getMessage());
        }
    }

    public void sendRegistrationOtpEmail(String recipientEmail, String otpCode, int expiryMinutes) {
        String subject = "EDL Job Portal — Your 6-Digit Email Verification Code: " + otpCode;
        String plainText = String.format(
                "EDL Job & Recruitment Portal — Email Verification%n%n"
                        + "Your 6-digit verification code is: %s%n%n"
                        + "Enter this code on the registration page to verify your email address (%s).%n"
                        + "This code expires in %d minutes. Do not share this code with anyone.%n",
                otpCode, recipientEmail, expiryMinutes
        );
        String html = buildOtpHtml(
                "Verify Your Email Address",
                "Use the 6-digit verification code below to verify <strong>%s</strong> and continue creating your applicant account:",
                "If you did not request to register on the EDL Job Portal, you can safely ignore this email.",
                recipientEmail,
                otpCode,
                expiryMinutes
        );
        dispatchOtpEmail(recipientEmail, subject, plainText, html, "registration OTP");
    }

    public void sendPasswordResetOtpEmail(String recipientEmail, String accountName, String otpCode, int expiryMinutes) {
        String subject = "EDL Job Portal — Password Reset Code: " + otpCode;
        String safeName = safe(accountName, "User");
        String plainText = String.format(
                "EDL Job & Recruitment Portal — Password Reset%n%n"
                        + "Hello %s,%n%n"
                        + "Your 6-digit password reset code is: %s%n%n"
                        + "Enter this code on the login page to reset the password for %s.%n"
                        + "This code expires in %d minutes. If you did not request a password reset, ignore this email.%n",
                safeName, otpCode, recipientEmail, expiryMinutes
        );
        String html = buildOtpHtml(
                "Reset Your Account Password",
                "Hello " + HtmlUtils.htmlEscape(safeName)
                        + ", use the 6-digit security code below to reset the password for <strong>%s</strong>:",
                "If you did not request a password reset on the EDL Job Portal, please ignore this email and your password will remain unchanged.",
                recipientEmail,
                otpCode,
                expiryMinutes
        );
        dispatchOtpEmail(recipientEmail, subject, plainText, html, "password reset OTP");
    }

    private void dispatchOtpEmail(
            String recipientEmail,
            String subject,
            String plainText,
            String html,
            String emailKind
    ) {
        if (!isConfigured()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Email verification is unavailable because Gmail SMTP is not configured on the server."
            );
        }

        try {
            deliverEmail(recipientEmail.trim(), subject, plainText, html);
            log.info("Sent {} email to {}.", emailKind, recipientEmail);
        } catch (Exception ex) {
            log.error("Failed to send {} email to {}: {}", emailKind, recipientEmail, ex.getMessage());
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Failed to deliver verification code via email. Please double-check the email address and try again."
            );
        }
    }

    private void deliverEmail(
            String recipientEmail,
            String subject,
            String plainText,
            String html
    ) throws Exception {
        if (isBrevoConfigured()) {
            sendViaBrevoApi(recipientEmail, subject, plainText, html);
            return;
        }
        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
        if (mailSender == null) {
            throw new IllegalStateException("JavaMailSender is unavailable");
        }
        sendHtmlEmail(mailSender, recipientEmail, subject, plainText, html);
    }

    private void sendViaBrevoApi(
            String recipientEmail,
            String subject,
            String plainText,
            String html
    ) throws Exception {
        String resolvedLogo = (publicLogoUrl != null && !publicLogoUrl.isBlank())
                ? publicLogoUrl.trim()
                : "https://edl-job-portal-tawny.vercel.app/push-icon.png";
        String renderedHtml = html.replace("cid:" + INLINE_LOGO_CID, HtmlUtils.htmlEscape(resolvedLogo));

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("sender", Map.of(
                "name", safe(senderName, "EDL Job Portal"),
                "email", resolveFromAddress()
        ));
        body.put("to", List.of(Map.of("email", recipientEmail)));
        body.put("subject", subject);
        body.put("htmlContent", renderedHtml);
        body.put("textContent", plainText);

        String json = objectMapper.writeValueAsString(body);
        HttpResponseData response = brevoTransport.postJson(
                safe(brevoEndpoint, "https://api.brevo.com/v3/smtp/email"),
                brevoApiKey.trim(),
                json
        );
        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            throw new IllegalStateException("Brevo API returned HTTP " + response.statusCode() + ": " + response.body());
        }
    }

    private void sendHtmlEmail(
            JavaMailSender mailSender,
            String recipientEmail,
            String subject,
            String plainText,
            String html
    ) throws Exception {
        MimeMessage mime = mailSender.createMimeMessage();
        MimeMessageHelper helper = new MimeMessageHelper(
                mime,
                MimeMessageHelper.MULTIPART_MODE_RELATED,
                StandardCharsets.UTF_8.name()
        );
        helper.setFrom(new InternetAddress(resolveFromAddress(), senderName, StandardCharsets.UTF_8.name()));
        helper.setTo(recipientEmail);
        helper.setSubject(subject);
        helper.setText(plainText, html);
        if (LOGO_RESOURCE.exists()) {
            helper.addInline(INLINE_LOGO_CID, LOGO_RESOURCE, "image/png");
        }
        mailSender.send(mime);
    }

    private String resolveFromAddress() {
        if (customFromAddress != null && !customFromAddress.isBlank()) {
            return customFromAddress.trim();
        }
        return smtpUsername != null ? smtpUsername.trim() : "";
    }

    private static String applyVariables(String template, Map<String, String> vars) {
        String out = template;
        for (Map.Entry<String, String> entry : vars.entrySet()) {
            out = out.replace("{{" + entry.getKey() + "}}", entry.getValue());
        }
        return out;
    }

    private static String safe(String value, String fallback) {
        return (value != null && !value.isBlank()) ? value.trim() : fallback;
    }

    private static String buildEmailHeaderHtml(String fallbackColor, String gradientCss, String title) {
        String logoCell = LOGO_RESOURCE.exists()
                ? """
                    <td style="vertical-align:middle;padding-right:14px;">
                      <img src="cid:%s" alt="EDL Logo" width="48" height="48" style="display:block;width:48px;height:48px;border-radius:9999px;background-color:#ffffff;border:2px solid #bae6fd;" />
                    </td>
                  """.formatted(INLINE_LOGO_CID)
                : "";

        return """
                <tr>
                  <td style="background-color:%s;background:%s;padding:22px 28px;color:#ffffff;">
                    <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                      <tr>
                        %s
                        <td style="vertical-align:middle;">
                          <div style="font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#e0f2fe;">EDL Job &amp; Recruitment Portal</div>
                          <h1 style="margin:4px 0 0;font-size:20px;font-weight:700;color:#ffffff;line-height:1.25;">%s</h1>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                """.formatted(fallbackColor, gradientCss, logoCell, HtmlUtils.htmlEscape(title));
    }

    private static String buildApprovalHtml(Map<String, String> vars, String body, String footer) {
        String escapedBodyHtml = HtmlUtils.htmlEscape(body).replace("\n", "<br/>");
        String escapedFooter = HtmlUtils.htmlEscape(footer);
        String headerHtml = buildEmailHeaderHtml(
                "#0369a1",
                "linear-gradient(135deg,#0369a1,#0284c7)",
                "Director Board Appointment Approval"
        );

        return """
                <!DOCTYPE html>
                <html lang="en">
                <body style="margin:0;padding:24px;background-color:#eef3f9;font-family:Arial,Helvetica,sans-serif;color:#1e293b;">
                  <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #cbd5e1;">
                    %s
                    <tr>
                      <td style="padding:26px 28px;">
                        <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;margin-bottom:20px;">
                          <tr>
                            <td style="padding:14px 16px;font-size:12px;line-height:1.7;color:#334155;">
                              <div><strong>Reference No:</strong> %s</div>
                              <div><strong>Position:</strong> %s</div>
                              <div><strong>Division:</strong> %s</div>
                              <div><strong>Decision Date:</strong> %s</div>
                              <div><strong>Status:</strong> <span style="display:inline-block;padding:2px 8px;border-radius:999px;background:#dcfce7;color:#166534;font-weight:700;">Approved</span></div>
                            </td>
                          </tr>
                        </table>
                        <div style="font-size:14px;line-height:1.7;color:#1e293b;">%s</div>
                        <div style="margin-top:18px;padding:12px 14px;border-left:3px solid #10b981;background:#ecfdf5;border-radius:6px;font-size:13px;color:#065f46;">
                          <strong>Board Remarks:</strong> %s
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:16px 28px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:11px;color:#64748b;line-height:1.5;">
                        %s
                      </td>
                    </tr>
                  </table>
                </body>
                </html>
                """.formatted(
                headerHtml,
                HtmlUtils.htmlEscape(vars.get("referenceNo")),
                HtmlUtils.htmlEscape(vars.get("jobTitle")),
                HtmlUtils.htmlEscape(vars.get("division")),
                HtmlUtils.htmlEscape(vars.get("date")),
                escapedBodyHtml,
                HtmlUtils.htmlEscape(vars.get("remark")),
                escapedFooter
        );
    }

    private static String buildOtpHtml(
            String headerTitle,
            String introTemplateWithPercentS,
            String ignoreNotice,
            String email,
            String otpCode,
            int expiryMinutes
    ) {
        String spacedOtp = HtmlUtils.htmlEscape(otpCode);
        String escapedEmail = HtmlUtils.htmlEscape(email);
        String introHtml = introTemplateWithPercentS.formatted(escapedEmail);
        String headerHtml = buildEmailHeaderHtml(
                "#0c2b4d",
                "linear-gradient(135deg,#0c2b4d,#0369a1)",
                headerTitle
        );
        return """
                <!DOCTYPE html>
                <html lang="en">
                <body style="margin:0;padding:24px;background-color:#eef3f9;font-family:Arial,Helvetica,sans-serif;color:#1e293b;">
                  <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #cbd5e1;">
                    %s
                    <tr>
                      <td style="padding:28px;">
                        <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#334155;">
                          %s
                        </p>
                        <div style="margin:22px 0;padding:18px 20px;background:#f0f9ff;border:1.5px dashed #38bdf8;border-radius:14px;text-align:center;">
                          <div style="font-size:34px;font-weight:800;letter-spacing:10px;color:#0c4a6e;font-family:'Courier New',Courier,monospace;">%s</div>
                        </div>
                        <p style="margin:0 0 8px;font-size:13px;color:#475569;line-height:1.5;">
                          This security code will expire in <strong>%d minutes</strong>.
                        </p>
                        <p style="margin:0;font-size:12px;color:#64748b;line-height:1.5;">
                          %s
                        </p>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:14px 28px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:11px;color:#64748b;">
                        Recruitment &amp; Selection Directorate • Electricity Distribution Lanka (EDL)
                      </td>
                    </tr>
                  </table>
                </body>
                </html>
                """.formatted(
                headerHtml,
                introHtml,
                spacedOtp,
                expiryMinutes,
                HtmlUtils.htmlEscape(ignoreNotice)
        );
    }
}
