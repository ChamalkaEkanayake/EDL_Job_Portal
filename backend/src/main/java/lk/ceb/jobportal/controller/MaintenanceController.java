package lk.ceb.jobportal.controller;

import lk.ceb.jobportal.dto.MaintenanceDtos.ActivateMaintenanceRequest;
import lk.ceb.jobportal.dto.MaintenanceDtos.MaintenanceBannerRequest;
import lk.ceb.jobportal.dto.MaintenanceDtos.MaintenanceStatusResponse;
import lk.ceb.jobportal.dto.MaintenanceDtos.ScheduleMaintenanceRequest;
import lk.ceb.jobportal.entity.UserEntity;
import lk.ceb.jobportal.entity.UserRole;
import lk.ceb.jobportal.repository.UserRepository;
import lk.ceb.jobportal.service.MaintenanceEventService;
import lk.ceb.jobportal.service.MaintenanceService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@RestController
@RequiredArgsConstructor
public class MaintenanceController {

    private final MaintenanceService maintenanceService;
    private final MaintenanceEventService eventService;
    private final UserRepository userRepository;

    @GetMapping("/api/maintenance")
    public ResponseEntity<MaintenanceStatusResponse> getPublicStatus() {
        return ResponseEntity.ok(maintenanceService.getStatus());
    }

    @GetMapping(value = "/api/maintenance/events", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter streamMaintenanceEvents() {
        return eventService.subscribe(maintenanceService.getStatus());
    }

    @PostMapping("/api/admin/maintenance/schedule")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<MaintenanceStatusResponse> scheduleMaintenance(
            @RequestBody ScheduleMaintenanceRequest request,
            Authentication authentication
    ) {
        UserEntity admin = requireAdmin(authentication);
        return ResponseEntity.ok(
                maintenanceService.scheduleMaintenance(request, admin.getName(), admin.getRole().name())
        );
    }

    @PostMapping("/api/admin/maintenance/activate")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<MaintenanceStatusResponse> activateEmergencyMaintenance(
            @RequestBody(required = false) ActivateMaintenanceRequest request,
            Authentication authentication
    ) {
        UserEntity admin = requireAdmin(authentication);
        return ResponseEntity.ok(
                maintenanceService.activateEmergencyMaintenance(request, admin.getName(), admin.getRole().name())
        );
    }

    @PostMapping("/api/admin/maintenance/end")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<MaintenanceStatusResponse> endOrCancelMaintenance(
            Authentication authentication
    ) {
        UserEntity admin = requireAdmin(authentication);
        return ResponseEntity.ok(
                maintenanceService.endOrCancelMaintenance(admin.getName(), admin.getRole().name())
        );
    }

    @PatchMapping("/api/admin/maintenance/banner")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<MaintenanceStatusResponse> updateBannerVisibility(
            @RequestBody MaintenanceBannerRequest request,
            Authentication authentication
    ) {
        UserEntity admin = requireAdmin(authentication);
        return ResponseEntity.ok(
                maintenanceService.updateBannerVisibility(
                        request != null && request.showBanner(),
                        admin.getName(),
                        admin.getRole().name()
                )
        );
    }

    private UserEntity requireAdmin(Authentication authentication) {
        if (authentication == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required.");
        }
        UserEntity user = userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found."));
        if (user.getRole() != UserRole.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Administrator permission required.");
        }
        return user;
    }
}
