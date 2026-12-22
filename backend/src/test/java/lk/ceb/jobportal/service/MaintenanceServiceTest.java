package lk.ceb.jobportal.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.FilterChain;
import lk.ceb.jobportal.dto.MaintenanceDtos.ActivateMaintenanceRequest;
import lk.ceb.jobportal.dto.MaintenanceDtos.MaintenanceStatusResponse;
import lk.ceb.jobportal.dto.MaintenanceDtos.ScheduleMaintenanceRequest;
import lk.ceb.jobportal.entity.PortalSettingsEntity;
import lk.ceb.jobportal.repository.PortalSettingsRepository;
import lk.ceb.jobportal.security.MaintenanceModeFilter;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.server.ResponseStatusException;

import java.lang.reflect.Proxy;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class MaintenanceServiceTest {

    private static final class MutableClock extends Clock {
        private Instant current;
        private final ZoneId zone;

        private MutableClock(Instant initial, ZoneId zone) {
            this.current = initial;
            this.zone = zone;
        }

        void setInstant(Instant next) {
            this.current = next;
        }

        @Override
        public ZoneId getZone() {
            return zone;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return new MutableClock(current, zone);
        }

        @Override
        public Instant instant() {
            return current;
        }
    }

    private static final class RecordingSideEffects implements MaintenanceSideEffectPort {
        final List<String> auditActions = new ArrayList<>();
        final List<String> notifications = new ArrayList<>();

        @Override
        public void logAudit(
                String actorName,
                String actorRole,
                String action,
                String target,
                String severity,
                String details
        ) {
            auditActions.add(action + "|" + severity);
        }

        @Override
        public void notifyAllPortals(String title, String statusTag) {
            notifications.add(statusTag + "|" + title);
        }
    }

    private PortalSettingsRepository repoBackedBy(AtomicReference<PortalSettingsEntity> store) {
        return (PortalSettingsRepository) Proxy.newProxyInstance(
                PortalSettingsRepository.class.getClassLoader(),
                new Class<?>[]{PortalSettingsRepository.class},
                (proxy, method, args) -> {
                    if ("findById".equals(method.getName())) {
                        return Optional.ofNullable(store.get());
                    }
                    if ("save".equals(method.getName())) {
                        PortalSettingsEntity entity = (PortalSettingsEntity) args[0];
                        store.set(entity);
                        return entity;
                    }
                    return null;
                }
        );
    }

    private PortalSettingsEntity baseSettings() {
        return PortalSettingsEntity.builder()
                .id(1L)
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

    @AfterEach
    void clearSecurity() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void scheduledMaintenanceAutoActivatesAndAutoRecoversAlongClock() {
        AtomicReference<PortalSettingsEntity> store = new AtomicReference<>(baseSettings());
        Instant t0 = Instant.parse("2026-12-22T10:00:00Z");
        MutableClock clock = new MutableClock(t0, ZoneId.of("UTC"));
        RecordingSideEffects sideEffects = new RecordingSideEffects();
        MaintenanceEventService eventService = new MaintenanceEventService();

        MaintenanceService service = new MaintenanceService(
                repoBackedBy(store),
                eventService,
                sideEffects,
                clock
        );

        assertThat(service.getStatus().state()).isEqualTo("ONLINE");

        // Schedule window for 10:15 -> 10:45 UTC
        MaintenanceStatusResponse scheduled = service.scheduleMaintenance(
                new ScheduleMaintenanceRequest(
                        "2026-12-22T10:15:00Z",
                        "2026-12-22T10:45:00Z",
                        "PostgreSQL index maintenance",
                        true,
                        false
                ),
                "Chamath Admin",
                "ADMIN"
        );

        assertThat(scheduled.state()).isEqualTo("SCHEDULED");
        assertThat(scheduled.scheduled()).isTrue();
        assertThat(scheduled.showBanner()).isFalse();
        assertThat(scheduled.maintenanceMode()).isFalse();

        MaintenanceStatusResponse bannerOn = service.updateBannerVisibility(true, "Chamath Admin", "ADMIN");
        assertThat(bannerOn.showBanner()).isTrue();
        assertThat(sideEffects.auditActions).contains("Enabled Maintenance Warning Banner|INFO");
        assertThat(scheduled.message()).isEqualTo("PostgreSQL index maintenance");
        assertThat(sideEffects.auditActions).contains("Scheduled System Maintenance|WARNING");
        assertThat(sideEffects.notifications).isNotEmpty();

        // Before start: tick must keep SCHEDULED
        clock.setInstant(Instant.parse("2026-12-22T10:10:00Z"));
        service.processScheduledTransitions();
        assertThat(service.getStatus().state()).isEqualTo("SCHEDULED");

        // At start: tick must auto-activate MAINTENANCE
        clock.setInstant(Instant.parse("2026-12-22T10:15:00Z"));
        service.processScheduledTransitions();
        MaintenanceStatusResponse active = service.getStatus();
        assertThat(active.state()).isEqualTo("MAINTENANCE");
        assertThat(active.maintenanceMode()).isTrue();
        assertThat(active.scheduledStartAt()).isNull();
        assertThat(active.scheduledEndAt()).isEqualTo("2026-12-22T10:45:00Z");
        assertThat(sideEffects.auditActions).contains("Auto-Activated Scheduled Maintenance|WARNING");

        // At end: tick must auto-recover back to ONLINE
        clock.setInstant(Instant.parse("2026-12-22T10:45:00Z"));
        service.processScheduledTransitions();
        MaintenanceStatusResponse recovered = service.getStatus();
        assertThat(recovered.state()).isEqualTo("ONLINE");
        assertThat(recovered.maintenanceMode()).isFalse();
        assertThat(recovered.scheduled()).isFalse();
        assertThat(recovered.scheduledEndAt()).isNull();
        assertThat(sideEffects.auditActions).contains("Auto-Ended Scheduled Maintenance|INFO");
    }

    @Test
    void emergencyActivationLocksImmediatelyAndManualEndRestoresOnline() {
        AtomicReference<PortalSettingsEntity> store = new AtomicReference<>(baseSettings());
        MutableClock clock = new MutableClock(Instant.parse("2026-12-22T12:00:00Z"), ZoneId.of("UTC"));
        RecordingSideEffects sideEffects = new RecordingSideEffects();
        MaintenanceService service = new MaintenanceService(
                repoBackedBy(store),
                new MaintenanceEventService(),
                sideEffects,
                clock
        );

        MaintenanceStatusResponse locked = service.activateEmergencyMaintenance(
                new ActivateMaintenanceRequest(null, "Emergency security patch", true, true),
                "System Admin",
                "ADMIN"
        );
        assertThat(locked.state()).isEqualTo("MAINTENANCE");
        assertThat(locked.maintenanceMode()).isTrue();
        assertThat(locked.message()).isEqualTo("Emergency security patch");
        assertThat(service.isMaintenanceActiveNow()).isTrue();
        assertThat(sideEffects.auditActions).contains("Activated Maintenance Mode|CRITICAL");

        MaintenanceStatusResponse restored = service.endOrCancelMaintenance("System Admin", "ADMIN");
        assertThat(restored.state()).isEqualTo("ONLINE");
        assertThat(restored.maintenanceMode()).isFalse();
        assertThat(service.isMaintenanceActiveNow()).isFalse();
        assertThat(sideEffects.auditActions).contains("Ended Maintenance Mode|INFO");
    }

    @Test
    void rejectsInvalidPastScheduleOrInvertedEndWindow() {
        AtomicReference<PortalSettingsEntity> store = new AtomicReference<>(baseSettings());
        MutableClock clock = new MutableClock(Instant.parse("2026-12-22T10:00:00Z"), ZoneId.of("UTC"));
        MaintenanceService service = new MaintenanceService(
                repoBackedBy(store),
                new MaintenanceEventService(),
                new RecordingSideEffects(),
                clock
        );

        assertThatThrownBy(() -> service.scheduleMaintenance(
                new ScheduleMaintenanceRequest("2026-12-22T10:00:05Z", null, "Too soon", false, false),
                "Admin",
                "ADMIN"
        )).isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode())
                        .isEqualTo(HttpStatus.BAD_REQUEST));

        assertThatThrownBy(() -> service.scheduleMaintenance(
                new ScheduleMaintenanceRequest("2026-12-22T10:30:00Z", "2026-12-22T10:20:00Z", "Bad end", false, false),
                "Admin",
                "ADMIN"
        )).isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode())
                        .isEqualTo(HttpStatus.BAD_REQUEST));
    }

    @Test
    void filterReturns503ForApplicantWhileAllowingAdminAndPublicMaintenanceStream() throws Exception {
        AtomicReference<PortalSettingsEntity> store = new AtomicReference<>(baseSettings());
        MutableClock clock = new MutableClock(Instant.parse("2026-12-22T10:00:00Z"), ZoneId.of("UTC"));
        MaintenanceService service = new MaintenanceService(
                repoBackedBy(store),
                new MaintenanceEventService(),
                new RecordingSideEffects(),
                clock
        );
        service.activateEmergencyMaintenance(
                new ActivateMaintenanceRequest(null, "Down for upgrade", false, false),
                "Admin",
                "ADMIN"
        );

        MaintenanceModeFilter filter = new MaintenanceModeFilter(service, new ObjectMapper());

        // 1. Non-admin applicant request -> 503 JSON
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        "applicant@edl.lk",
                        null,
                        List.of(new SimpleGrantedAuthority("ROLE_APPLICANT"))
                )
        );
        MockHttpServletRequest appReq = new MockHttpServletRequest("POST", "/api/applications");
        MockHttpServletResponse appRes = new MockHttpServletResponse();
        AtomicBoolean appPassed = new AtomicBoolean(false);
        FilterChain appChain = (req, res) -> appPassed.set(true);
        filter.doFilter(appReq, appRes, appChain);

        assertThat(appPassed.get()).isFalse();
        assertThat(appRes.getStatus()).isEqualTo(503);
        assertThat(appRes.getContentAsString()).contains("MAINTENANCE_MODE");
        assertThat(appRes.getContentAsString()).contains("Down for upgrade");

        // 2. Allowlisted maintenance SSE endpoint -> bypasses filter even for non-admin
        MockHttpServletRequest sseReq = new MockHttpServletRequest("GET", "/api/maintenance/events");
        MockHttpServletResponse sseRes = new MockHttpServletResponse();
        AtomicBoolean ssePassed = new AtomicBoolean(false);
        filter.doFilter(sseReq, sseRes, (req, res) -> ssePassed.set(true));
        assertThat(ssePassed.get()).isTrue();

        // 3. Admin role -> passes through during maintenance
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        "admin@edl.lk",
                        null,
                        List.of(new SimpleGrantedAuthority("ROLE_ADMIN"))
                )
        );
        MockHttpServletRequest adminReq = new MockHttpServletRequest("GET", "/api/portal/bootstrap");
        MockHttpServletResponse adminRes = new MockHttpServletResponse();
        AtomicBoolean adminPassed = new AtomicBoolean(false);
        filter.doFilter(adminReq, adminRes, (req, res) -> adminPassed.set(true));
        assertThat(adminPassed.get()).isTrue();
    }
}
