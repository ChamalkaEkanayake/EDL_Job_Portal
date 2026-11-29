package lk.ceb.jobportal.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "portal_settings")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PortalSettingsEntity {

    @Id
    private Long id;

    @Column(name = "recruitment_cycle", nullable = false, length = 30)
    private String recruitmentCycle;

    @Column(name = "max_upload_size_mb", nullable = false)
    private Integer maxUploadSizeMb;

    @Column(name = "allowed_file_types", nullable = false, length = 30)
    private String allowedFileTypes;

    @Column(name = "session_timeout_minutes", nullable = false)
    private Integer sessionTimeoutMinutes;

    @Column(name = "allow_applicant_registration", nullable = false)
    private Boolean allowApplicantRegistration;

    @Column(name = "require_jp_certification_notice", nullable = false)
    private Boolean requireJpCertificationNotice;

    @Column(name = "automated_candidate_alerts", nullable = false)
    private Boolean automatedCandidateAlerts;

    @Column(name = "maintenance_mode", nullable = false)
    private Boolean maintenanceMode;

    @Column(name = "announcement_banner", columnDefinition = "TEXT")
    private String announcementBanner;
}
