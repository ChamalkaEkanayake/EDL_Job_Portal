package lk.ceb.jobportal.service;

import jakarta.annotation.PostConstruct;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import lk.ceb.jobportal.entity.NotificationTemplateEntity;
import lk.ceb.jobportal.repository.NotificationTemplateRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.util.HtmlUtils;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.Map;

/**
 * Dispatches real transactional emails (e.g. Director Board appointment approvals)
 * over Gmail SMTP using the editable templates stored in notification_templates.
 */
@Slf4j
@Service
public class EmailService {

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

    private final ObjectProvider<JavaMailSender> mailSenderProvider;
    private final NotificationTemplateRepository templateRepository;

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

    public EmailService(
            ObjectProvider<JavaMailSender> mailSenderProvider,
            NotificationTemplateRepository templateRepository
    ) {
        this.mailSenderProvider = mailSenderProvider;
        this.templateRepository = templateRepository;
    }

    @PostConstruct
    void logMailStatus() {
        if (isConfigured()) {
            log.info("Gmail SMTP email delivery ready (sender: {}).", resolveFromAddress());
        } else {
            log.info("Gmail SMTP credentials not configured yet; approval emails will be skipped until MAIL_USERNAME and MAIL_PASSWORD are set.");
        }
    }

    public boolean isConfigured() {
        return mailEnabled
                && mailSenderProvider.getIfAvailable() != null
                && smtpUsername != null && !smtpUsername.isBlank()
                && smtpPassword != null && !smtpPassword.isBlank();
    }

    @Async
    public void sendBoardApprovalEmail(BoardApprovalEmailPayload payload) {
        if (payload == null || payload.candidateEmail() == null || payload.candidateEmail().isBlank()) {
            return;
        }
        if (!isConfigured()) {
            log.info("Skipping Board Approval email for {} ({}): Gmail SMTP is not configured.",
                    payload.candidateEmail(), payload.referenceNo());
            return;
        }

        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
        if (mailSender == null) {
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
            MimeMessage mime = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mime, true, StandardCharsets.UTF_8.name());
            helper.setFrom(new InternetAddress(resolveFromAddress(), senderName, StandardCharsets.UTF_8.name()));
            helper.setTo(payload.candidateEmail().trim());
            helper.setSubject(subject);
            helper.setText(plainText, html);

            mailSender.send(mime);
            log.info("Board Approval email sent to {} (Ref: {}).", payload.candidateEmail(), payload.referenceNo());
        } catch (Exception ex) {
            log.error("Failed to send Board Approval email to {} (Ref: {}): {}",
                    payload.candidateEmail(), payload.referenceNo(), ex.getMessage());
        }
    }

    private String resolveFromAddress() {
        return (customFromAddress != null && !customFromAddress.isBlank())
                ? customFromAddress.trim()
                : smtpUsername.trim();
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

    private static String buildApprovalHtml(Map<String, String> vars, String body, String footer) {
        String escapedBodyHtml = HtmlUtils.htmlEscape(body).replace("\n", "<br/>");
        String escapedFooter = HtmlUtils.htmlEscape(footer);

        return """
                <!DOCTYPE html>
                <html lang="en">
                <body style="margin:0;padding:24px;background-color:#eef3f9;font-family:Arial,Helvetica,sans-serif;color:#1e293b;">
                  <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #cbd5e1;">
                    <tr>
                      <td style="background:linear-gradient(135deg,#0369a1,#0284c7);padding:24px 28px;color:#ffffff;">
                        <div style="font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;opacity:0.88;">EDL Job &amp; Recruitment Portal</div>
                        <h1 style="margin:6px 0 0;font-size:20px;font-weight:700;color:#ffffff;">Director Board Appointment Approval</h1>
                      </td>
                    </tr>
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
                HtmlUtils.htmlEscape(vars.get("referenceNo")),
                HtmlUtils.htmlEscape(vars.get("jobTitle")),
                HtmlUtils.htmlEscape(vars.get("division")),
                HtmlUtils.htmlEscape(vars.get("date")),
                escapedBodyHtml,
                HtmlUtils.htmlEscape(vars.get("remark")),
                escapedFooter
        );
    }
}
