package lk.ceb.jobportal.service;

/**
 * Side-effect port for recording audit logs and broadcasting portal-wide
 * notifications when system maintenance schedules or states change.
 */
public interface MaintenanceSideEffectPort {

    void logAudit(
            String actorName,
            String actorRole,
            String action,
            String target,
            String severity,
            String details
    );

    void notifyAllPortals(String title, String statusTag);
}
