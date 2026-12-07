package lk.ceb.jobportal.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "notifications")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NotificationEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "target_role", nullable = false, length = 30)
    private String targetRole;

    @Column(name = "target_email", length = 150)
    private String targetEmail;

    @Column(name = "title", nullable = false, length = 300)
    private String title;

    @Column(name = "category", nullable = false, length = 40)
    private String category;

    @Column(name = "status_tag", nullable = false, length = 60)
    private String statusTag;

    @Column(name = "action_required", nullable = false)
    private Boolean actionRequired;

    @Column(name = "action_path", length = 150)
    private String actionPath;

    @Column(name = "is_read", nullable = false)
    private Boolean isRead;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        if (actionRequired == null) {
            actionRequired = false;
        }
        if (isRead == null) {
            isRead = false;
        }
    }
}
