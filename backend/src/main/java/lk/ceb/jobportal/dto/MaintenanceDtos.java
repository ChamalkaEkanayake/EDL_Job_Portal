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
            boolean showBanner,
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
            Boolean notifyUsers,
            Boolean showBanner
    ) {
    }

    public record ActivateMaintenanceRequest(
            String scheduledEndAt,
            String message,
            Boolean notifyUsers,
            Boolean showBanner
    ) {
    }

    public record MaintenanceBannerRequest(
            boolean showBanner
    ) {
    }
}
