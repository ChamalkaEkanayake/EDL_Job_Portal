package lk.ceb.jobportal.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

@Entity
@Table(name = "notification_templates")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NotificationTemplateEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "event_key", nullable = false, unique = true, length = 60)
    private String eventKey;

    @Column(name = "title", nullable = false, length = 150)
    private String title;

    @Column(name = "trigger_status", nullable = false, length = 60)
    private String triggerStatus;

    @Column(name = "email_enabled", nullable = false)
    private Boolean emailEnabled;

    @Column(name = "sms_enabled", nullable = false)
    private Boolean smsEnabled;

    @Column(name = "portal_enabled", nullable = false)
    private Boolean portalEnabled;

    @Column(name = "subject", nullable = false, length = 255)
    private String subject;

    @Column(name = "body", nullable = false, columnDefinition = "TEXT")
    private String body;

    @Column(name = "footer_disclaimer", columnDefinition = "TEXT")
    private String footerDisclaimer;

    @Column(name = "last_updated", nullable = false)
    private LocalDate lastUpdated;

    @PrePersist
    @PreUpdate
    protected void onSave() {
        lastUpdated = LocalDate.now();
    }
}
