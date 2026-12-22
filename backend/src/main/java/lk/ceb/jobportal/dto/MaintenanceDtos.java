package lk.ceb.jobportal.dto;

public final class MaintenanceDtos {

    private MaintenanceDtos() {
    }

    public enum MaintenanceState {
        ONLINE,
        SCHEDULED,
        MAINTENANCE
    }

    public record MaintenanceStatusResponse(
            String state,
            boolean maintenanceMode,
            boolean scheduled,
            String message,
            String scheduledStartAt,
            String scheduledEndAt,
            String serverNow,
            String updatedBy,
            String updatedAt
    ) {
    }

    public record ScheduleMaintenanceRequest(
            String scheduledStartAt,
            String scheduledEndAt,
            String message,
            Boolean notifyUsers
    ) {
    }

    public record ActivateMaintenanceRequest(
            String scheduledEndAt,
            String message,
            Boolean notifyUsers
    ) {
    }
}
