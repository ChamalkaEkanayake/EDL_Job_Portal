package lk.ceb.jobportal.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "seasonal_branding_config")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SeasonalBrandingConfigEntity {

    @Id
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(name = "active_preset", nullable = false, length = 40)
    private SeasonalBrandPreset activePreset;

    @Column(name = "logo_ornament_enabled", nullable = false)
    private Boolean logoOrnamentEnabled;

    @Column(name = "chatbot_ornament_enabled", nullable = false)
    private Boolean chatbotOrnamentEnabled;

    @Column(name = "greeting_pill_enabled", nullable = false)
    private Boolean greetingPillEnabled;

    @Column(name = "custom_greeting", length = 120)
    private String customGreeting;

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
