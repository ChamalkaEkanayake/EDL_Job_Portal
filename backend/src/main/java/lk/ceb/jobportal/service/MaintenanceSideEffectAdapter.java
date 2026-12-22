package lk.ceb.jobportal.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Bridges maintenance transitions to PostgreSQL audit logs and cross-role
 * in-app + FCM notifications without coupling MaintenanceService to JPA mappers.
 */
@Component
@RequiredArgsConstructor
public class MaintenanceSideEffectAdapter implements MaintenanceSideEffectPort {

    private static final List<String> ALL_PORTAL_ROLES = List.of("APPLICANT", "HR", "DIRECTOR", "ADMIN");

    private final PortalMapperService mapper;

    @Override
    public void logAudit(
            String actorName,
            String actorRole,
            String action,
            String target,
            String severity,
            String details
    ) {
        mapper.appendAudit(actorName, actorRole, action, target, "SETTINGS", severity, details);
    }

    @Override
    public void notifyAllPortals(String title, String statusTag) {
        for (String role : ALL_PORTAL_ROLES) {
            String actionPath = switch (role) {
                case "ADMIN" -> "/admin/dashboard";
                case "HR" -> "/hr/dashboard";
                case "DIRECTOR" -> "/director/dashboard";
                default -> "/applicant/dashboard";
            };
            mapper.pushPortalNotification(
                    role,
                    null,
                    title,
                    "System",
                    statusTag,
                    false,
                    actionPath
            );
        }
    }
}
