package lk.ceb.jobportal.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "global_theme_config")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ThemeConfigEntity {

    @Id
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(name = "current_theme", nullable = false, length = 40)
    private PortalTheme currentTheme;

    @Column(name = "animations_enabled", nullable = false)
    private Boolean animationsEnabled;

    @Column(name = "festive_banner_enabled", nullable = false)
    private Boolean festiveBannerEnabled;

    @Enumerated(EnumType.STRING)
    @Column(name = "scheduled_theme", length = 40)
    private PortalTheme scheduledTheme;

    @Column(name = "scheduled_activate_at")
    private LocalDateTime scheduledActivateAt;

    @Column(name = "auto_seasonal_enabled", nullable = false)
    private Boolean autoSeasonalEnabled;

    @Column(name = "updated_by")
    private Long updatedBy;

    @Column(name = "updated_by_name", nullable = false, length = 150)
    private String updatedByName;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (id == null) id = 1L;
        if (createdAt == null) createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
