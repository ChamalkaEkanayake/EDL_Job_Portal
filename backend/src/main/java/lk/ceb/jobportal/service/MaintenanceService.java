package lk.ceb.jobportal.service;

import lk.ceb.jobportal.dto.MaintenanceDtos.ActivateMaintenanceRequest;
import lk.ceb.jobportal.dto.MaintenanceDtos.MaintenanceState;
import lk.ceb.jobportal.dto.MaintenanceDtos.MaintenanceStatusResponse;
import lk.ceb.jobportal.dto.MaintenanceDtos.ScheduleMaintenanceRequest;
import lk.ceb.jobportal.entity.PortalSettingsEntity;
import lk.ceb.jobportal.repository.PortalSettingsRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;

/**
 * Coordinates the global 3-state system maintenance lifecycle (ONLINE, SCHEDULED, MAINTENANCE),
 * PostgreSQL persistence, scheduled automatic start/recovery ticks, and live SSE broadcasts.
 */
@Slf4j
@Service
public class MaintenanceService {

    public static final long SETTINGS_SINGLETON_ID = 1L;
    public static final String DEFAULT_SCHEDULED_MESSAGE =
            "Scheduled CEB EDL Job Portal system maintenance will begin shortly. Please save or submit any pending applications before the countdown ends.";
    public static final String DEFAULT_ACTIVE_MESSAGE =
            "The CEB EDL Job Portal is currently undergoing essential system maintenance. All services will resume automatically once maintenance is complete.";

    private static final DateTimeFormatter READABLE_DT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    private final PortalSettingsRepository portalSettingsRepository;
    private final MaintenanceEventService eventService;
    private final MaintenanceSideEffectPort sideEffectPort;
    private final Clock clock;

    @Autowired
    public MaintenanceService(
            PortalSettingsRepository portalSettingsRepository,
            MaintenanceEventService eventService,
            MaintenanceSideEffectPort sideEffectPort
    ) {
        this(portalSettingsRepository, eventService, sideEffectPort, Clock.systemDefaultZone());
    }

    MaintenanceService(
            PortalSettingsRepository portalSettingsRepository,
            MaintenanceEventService eventService,
            MaintenanceSideEffectPort sideEffectPort,
            Clock clock
    ) {
        this.portalSettingsRepository = portalSettingsRepository;
        this.eventService = eventService;
        this.sideEffectPort = sideEffectPort;
        this.clock = clock;
    }

    public MaintenanceStatusResponse getStatus() {
        PortalSettingsEntity settings = portalSettingsRepository.findById(SETTINGS_SINGLETON_ID)
                .orElseGet(this::defaultSettings);
        return toStatusResponse(settings, LocalDateTime.now(clock));
    }

    @Transactional
    public synchronized MaintenanceStatusResponse scheduleMaintenance(
            ScheduleMaintenanceRequest req,
            String adminName,
            String adminRole
    ) {
        if (req == null || req.scheduledStartAt() == null || req.scheduledStartAt().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Maintenance start date and time are required.");
        }

        LocalDateTime now = LocalDateTime.now(clock);
        LocalDateTime start = parseTimestamp(req.scheduledStartAt(), "scheduled start time");
        if (!start.isAfter(now.plusSeconds(15))) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Scheduled start time must be at least 15 seconds in the future. Use Emergency Maintenance to lock immediately."
            );
        }

        LocalDateTime end = null;
        if (req.scheduledEndAt() != null && !req.scheduledEndAt().isBlank()) {
            end = parseTimestamp(req.scheduledEndAt(), "estimated completion time");
            if (!end.isAfter(start)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Estimated completion time must be after the scheduled start time."
                );
            }
        }

        PortalSettingsEntity settings = loadOrInitSettings();
        String cleanMessage = normalizeMessage(req.message(), DEFAULT_SCHEDULED_MESSAGE);
        String actor = cleanActor(adminName);

        settings.setMaintenanceMode(false);
        settings.setMaintenanceScheduledStart(start);
        settings.setMaintenanceScheduledEnd(end);
        settings.setMaintenanceMessage(cleanMessage);
        if (req.showBanner() != null) {
            settings.setMaintenanceShowBanner(Boolean.TRUE.equals(req.showBanner()));
        } else if (settings.getMaintenanceShowBanner() == null) {
            settings.setMaintenanceShowBanner(false);
        }
        settings.setMaintenanceUpdatedBy(actor);
        settings.setMaintenanceUpdatedAt(now);

        PortalSettingsEntity saved = portalSettingsRepository.save(settings);
        MaintenanceStatusResponse response = toStatusResponse(saved, now);
        eventService.broadcast(response);

        String windowDetails = "Starts at " + start.format(READABLE_DT)
                + (end != null ? ", estimated end " + end.format(READABLE_DT) : "");
        sideEffectPort.logAudit(
                actor,
                adminRole,
                "Scheduled System Maintenance",
                "Global Portal",
                "WARNING",
                windowDetails + ". Notice: " + cleanMessage
        );

        if (!Boolean.FALSE.equals(req.notifyUsers())) {
            sideEffectPort.notifyAllPortals(
                    "Scheduled maintenance at " + start.format(READABLE_DT) + ". Please complete pending tasks beforehand.",
                    "Scheduled Maintenance"
            );
        }

        return response;
    }

    @Transactional
    public synchronized MaintenanceStatusResponse activateEmergencyMaintenance(
            ActivateMaintenanceRequest req,
            String adminName,
            String adminRole
    ) {
        LocalDateTime now = LocalDateTime.now(clock);
        LocalDateTime end = null;
        if (req != null && req.scheduledEndAt() != null && !req.scheduledEndAt().isBlank()) {
            end = parseTimestamp(req.scheduledEndAt(), "estimated completion time");
            if (!end.isAfter(now)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Estimated completion time must be in the future."
                );
            }
        }

        PortalSettingsEntity settings = loadOrInitSettings();
        String cleanMessage = normalizeMessage(req != null ? req.message() : null, DEFAULT_ACTIVE_MESSAGE);
        String actor = cleanActor(adminName);

        settings.setMaintenanceMode(true);
        settings.setMaintenanceScheduledStart(null);
        settings.setMaintenanceScheduledEnd(end);
        settings.setMaintenanceMessage(cleanMessage);
        if (req != null && req.showBanner() != null) {
            settings.setMaintenanceShowBanner(Boolean.TRUE.equals(req.showBanner()));
        } else if (settings.getMaintenanceShowBanner() == null) {
            settings.setMaintenanceShowBanner(false);
        }
        settings.setMaintenanceUpdatedBy(actor);
        settings.setMaintenanceUpdatedAt(now);

        PortalSettingsEntity saved = portalSettingsRepository.save(settings);
        MaintenanceStatusResponse response = toStatusResponse(saved, now);
        eventService.broadcast(response);

        sideEffectPort.logAudit(
                actor,
                adminRole,
                "Activated Maintenance Mode",
                "Global Portal",
                "CRITICAL",
                (end != null ? "Estimated end: " + end.format(READABLE_DT) + ". " : "Immediate lock without auto-end timer. ")
                        + cleanMessage
        );

        if (req == null || !Boolean.FALSE.equals(req.notifyUsers())) {
            sideEffectPort.notifyAllPortals(
                    "CEB Job Portal entered Maintenance Mode. Non-admin access is temporarily paused.",
                    "Maintenance Active"
            );
        }

        return response;
    }

    @Transactional
    public synchronized MaintenanceStatusResponse endOrCancelMaintenance(String adminName, String adminRole) {
        PortalSettingsEntity settings = loadOrInitSettings();
        LocalDateTime now = LocalDateTime.now(clock);
        boolean wasActive = Boolean.TRUE.equals(settings.getMaintenanceMode());
        boolean wasScheduled = settings.getMaintenanceScheduledStart() != null;
        String actor = cleanActor(adminName);

        settings.setMaintenanceMode(false);
        settings.setMaintenanceScheduledStart(null);
        settings.setMaintenanceScheduledEnd(null);
        settings.setMaintenanceMessage(null);
        settings.setMaintenanceUpdatedBy(actor);
        settings.setMaintenanceUpdatedAt(now);

        PortalSettingsEntity saved = portalSettingsRepository.save(settings);
        MaintenanceStatusResponse response = toStatusResponse(saved, now);
        eventService.broadcast(response);

        if (wasActive || wasScheduled) {
            sideEffectPort.logAudit(
                    actor,
                    adminRole,
                    wasActive ? "Ended Maintenance Mode" : "Cancelled Scheduled Maintenance",
                    "Global Portal",
                    "INFO",
                    wasActive
                            ? "All portals unlocked and restored to Online mode."
                            : "Previously scheduled maintenance window was cancelled."
            );
            sideEffectPort.notifyAllPortals(
                    wasActive
                            ? "System maintenance is complete. All CEB Job Portal services are back online."
                            : "The previously scheduled portal maintenance window has been cancelled.",
                    "Portal Online"
            );
        }

        return response;
    }

    /**
     * Synchronizes maintenance scheduling fields and broadcasts SSE updates when the
     * Portal Configuration toggle in Department Settings saves settings directly.
     */
    public synchronized MaintenanceStatusResponse syncFromLegacySettingsToggle(
            PortalSettingsEntity saved,
            String adminName
    ) {
        LocalDateTime now = LocalDateTime.now(clock);
        if (Boolean.TRUE.equals(saved.getMaintenanceMode())) {
            saved.setMaintenanceScheduledStart(null);
            if (saved.getMaintenanceMessage() == null || saved.getMaintenanceMessage().isBlank()) {
                saved.setMaintenanceMessage(DEFAULT_ACTIVE_MESSAGE);
            }
        } else {
            saved.setMaintenanceScheduledStart(null);
            saved.setMaintenanceScheduledEnd(null);
        }
        saved.setMaintenanceUpdatedBy(cleanActor(adminName));
        saved.setMaintenanceUpdatedAt(now);
        PortalSettingsEntity persisted = portalSettingsRepository.save(saved);
        MaintenanceStatusResponse response = toStatusResponse(persisted, now);
        eventService.broadcast(response);
        return response;
    }

    @Scheduled(fixedDelay = 2000)
    @Transactional
    public synchronized void processScheduledTransitions() {
        PortalSettingsEntity settings = portalSettingsRepository.findById(SETTINGS_SINGLETON_ID).orElse(null);
        if (settings == null) {
            return;
        }

        LocalDateTime now = LocalDateTime.now(clock);
        boolean active = Boolean.TRUE.equals(settings.getMaintenanceMode());
        LocalDateTime start = settings.getMaintenanceScheduledStart();
        LocalDateTime end = settings.getMaintenanceScheduledEnd();

        if (!active && start != null && !start.isAfter(now)) {
            if (end != null && !end.isAfter(now)) {
                settings.setMaintenanceMode(false);
                settings.setMaintenanceScheduledStart(null);
                settings.setMaintenanceScheduledEnd(null);
                settings.setMaintenanceMessage(null);
                settings.setMaintenanceUpdatedBy("System Scheduler");
                settings.setMaintenanceUpdatedAt(now);
                PortalSettingsEntity saved = portalSettingsRepository.save(settings);
                eventService.broadcast(toStatusResponse(saved, now));
                return;
            }

            settings.setMaintenanceMode(true);
            settings.setMaintenanceScheduledStart(null);
            if (settings.getMaintenanceMessage() == null || settings.getMaintenanceMessage().isBlank()
                    || DEFAULT_SCHEDULED_MESSAGE.equals(settings.getMaintenanceMessage())) {
                settings.setMaintenanceMessage(DEFAULT_ACTIVE_MESSAGE);
            }
            settings.setMaintenanceUpdatedBy("System Scheduler");
            settings.setMaintenanceUpdatedAt(now);
            PortalSettingsEntity saved = portalSettingsRepository.save(settings);
            MaintenanceStatusResponse response = toStatusResponse(saved, now);
            eventService.broadcast(response);

            sideEffectPort.logAudit(
                    "System Scheduler",
                    "ADMIN",
                    "Auto-Activated Scheduled Maintenance",
                    "Global Portal",
                    "WARNING",
                    end != null
                            ? "Scheduled maintenance started automatically. Estimated recovery: " + end.format(READABLE_DT)
                            : "Scheduled maintenance started automatically."
            );
            sideEffectPort.notifyAllPortals(
                    "Scheduled system maintenance has begun. Services will resume automatically once complete.",
                    "Maintenance Active"
            );
            return;
        }

        if (active && end != null && !end.isAfter(now)) {
            settings.setMaintenanceMode(false);
            settings.setMaintenanceScheduledStart(null);
            settings.setMaintenanceScheduledEnd(null);
            settings.setMaintenanceMessage(null);
            settings.setMaintenanceUpdatedBy("System Scheduler");
            settings.setMaintenanceUpdatedAt(now);
            PortalSettingsEntity saved = portalSettingsRepository.save(settings);
            MaintenanceStatusResponse response = toStatusResponse(saved, now);
            eventService.broadcast(response);

            sideEffectPort.logAudit(
                    "System Scheduler",
                    "ADMIN",
                    "Auto-Ended Scheduled Maintenance",
                    "Global Portal",
                    "INFO",
                    "Estimated completion time reached. Portal automatically unlocked."
            );
            sideEffectPort.notifyAllPortals(
                    "System maintenance is complete. All CEB Job Portal services are back online.",
                    "Portal Online"
            );
        }
    }

    @Transactional
    public synchronized MaintenanceStatusResponse updateBannerVisibility(
            boolean showBanner,
            String adminName,
            String adminRole
    ) {
        PortalSettingsEntity settings = loadOrInitSettings();
        LocalDateTime now = LocalDateTime.now(clock);
        String actor = cleanActor(adminName);

        settings.setMaintenanceShowBanner(showBanner);
        settings.setMaintenanceUpdatedBy(actor);
        settings.setMaintenanceUpdatedAt(now);

        PortalSettingsEntity saved = portalSettingsRepository.save(settings);
        MaintenanceStatusResponse response = toStatusResponse(saved, now);
        eventService.broadcast(response);

        sideEffectPort.logAudit(
                actor,
                adminRole,
                showBanner ? "Enabled Maintenance Warning Banner" : "Disabled Maintenance Warning Banner",
                "Global Portal",
                "INFO",
                showBanner
                        ? "Top maintenance notice banner turned ON for portal users."
                        : "Top maintenance notice banner turned OFF (compact top-right countdown only)."
        );

        return response;
    }

    public boolean isMaintenanceActiveNow() {
        PortalSettingsEntity settings = portalSettingsRepository.findById(SETTINGS_SINGLETON_ID).orElse(null);
        return settings != null && Boolean.TRUE.equals(settings.getMaintenanceMode());
    }

    public MaintenanceStatusResponse toStatusResponse(PortalSettingsEntity settings, LocalDateTime now) {
        boolean active = Boolean.TRUE.equals(settings.getMaintenanceMode());
        LocalDateTime start = settings.getMaintenanceScheduledStart();
        LocalDateTime end = settings.getMaintenanceScheduledEnd();

        MaintenanceState state;
        boolean scheduled = false;
        if (active) {
            state = MaintenanceState.MAINTENANCE;
        } else if (start != null) {
            state = MaintenanceState.SCHEDULED;
            scheduled = true;
        } else {
            state = MaintenanceState.ONLINE;
        }

        String defaultMessage = active ? DEFAULT_ACTIVE_MESSAGE : (scheduled ? DEFAULT_SCHEDULED_MESSAGE : "");
        String msg = settings.getMaintenanceMessage() != null && !settings.getMaintenanceMessage().isBlank()
                ? settings.getMaintenanceMessage().trim()
                : defaultMessage;

        return new MaintenanceStatusResponse(
                state.name(),
                active,
                scheduled,
                Boolean.TRUE.equals(settings.getMaintenanceShowBanner()),
                msg,
                toIsoUtc(start),
                toIsoUtc(end),
                clock.instant().toString(),
                settings.getMaintenanceUpdatedBy() != null ? settings.getMaintenanceUpdatedBy() : "System",
                toIsoUtc(settings.getMaintenanceUpdatedAt())
        );
    }

    private PortalSettingsEntity loadOrInitSettings() {
        return portalSettingsRepository.findById(SETTINGS_SINGLETON_ID)
                .orElseGet(() -> portalSettingsRepository.save(defaultSettings()));
    }

    private PortalSettingsEntity defaultSettings() {
        return PortalSettingsEntity.builder()
                .id(SETTINGS_SINGLETON_ID)
                .recruitmentCycle("2026/2027")
                .maxUploadSizeMb(5)
                .allowedFileTypes("PDF_ONLY")
                .sessionTimeoutMinutes(30)
                .allowApplicantRegistration(true)
                .requireJpCertificationNotice(true)
                .automatedCandidateAlerts(true)
                .maintenanceMode(false)
                .maintenanceShowBanner(false)
                .announcementBanner("")
                .build();
    }

    private LocalDateTime parseTimestamp(String raw, String fieldLabel) {
        String trimmed = raw.trim();
        ZoneId zone = clock.getZone();
        try {
            Instant instant = Instant.parse(trimmed);
            return LocalDateTime.ofInstant(instant, zone);
        } catch (DateTimeParseException ignored) {
            // fallback to OffsetDateTime or LocalDateTime
        }
        try {
            OffsetDateTime odt = OffsetDateTime.parse(trimmed);
            return LocalDateTime.ofInstant(odt.toInstant(), zone);
        } catch (DateTimeParseException ignored) {
            // fallback to LocalDateTime
        }
        try {
            return LocalDateTime.parse(trimmed);
        } catch (DateTimeParseException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid " + fieldLabel + " format. Expected ISO-8601 timestamp."
            );
        }
    }

    private String toIsoUtc(LocalDateTime dt) {
        if (dt == null) return null;
        return dt.atZone(clock.getZone()).toInstant().toString();
    }

    private String normalizeMessage(String raw, String fallback) {
        if (raw == null || raw.isBlank()) {
            return fallback;
        }
        String trimmed = raw.trim();
        return trimmed.length() > 400 ? trimmed.substring(0, 400) : trimmed;
    }

    private String cleanActor(String actorName) {
        return actorName != null && !actorName.isBlank() ? actorName.trim() : "System Admin";
    }
}
