package lk.ceb.jobportal.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "theme_change_history")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ThemeChangeHistoryEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(name = "previous_theme", nullable = false, length = 40)
    private PortalTheme previousTheme;

    @Enumerated(EnumType.STRING)
    @Column(name = "new_theme", nullable = false, length = 40)
    private PortalTheme newTheme;

    @Column(name = "animations_enabled", nullable = false)
    private Boolean animationsEnabled;

    @Column(name = "festive_banner_enabled", nullable = false)
    private Boolean festiveBannerEnabled;

    @Column(name = "changed_by")
    private Long changedBy;

    @Column(name = "changed_by_name", nullable = false, length = 150)
    private String changedByName;

    @Column(name = "changed_by_email", nullable = false, length = 150)
    private String changedByEmail;

    @Column(name = "note", length = 255)
    private String note;

    @Column(name = "changed_at", nullable = false)
    private LocalDateTime changedAt;

    @PrePersist
    protected void onCreate() {
        if (changedAt == null) changedAt = LocalDateTime.now();
    }
}
