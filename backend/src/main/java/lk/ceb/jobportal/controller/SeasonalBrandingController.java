package lk.ceb.jobportal.controller;

import lk.ceb.jobportal.dto.SeasonalBrandingDtos.*;
import lk.ceb.jobportal.entity.UserEntity;
import lk.ceb.jobportal.entity.UserRole;
import lk.ceb.jobportal.repository.UserRepository;
import lk.ceb.jobportal.service.SeasonalBrandingEventService;
import lk.ceb.jobportal.service.SeasonalBrandingService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@RestController
@RequiredArgsConstructor
public class SeasonalBrandingController {

    private final SeasonalBrandingService brandingService;
    private final SeasonalBrandingEventService eventService;
    private final UserRepository userRepository;

    @GetMapping("/api/branding")
    public ResponseEntity<SeasonalBrandingResponse> getPublicBranding() {
        return ResponseEntity.ok(brandingService.getPublicBranding());
    }

    @GetMapping(value = "/api/branding/events", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter streamBrandingEvents() {
        return eventService.subscribe();
    }

    @GetMapping("/api/admin/branding")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<AdminSeasonalBrandingResponse> getAdminBranding(Authentication authentication) {
        requireAdmin(authentication);
        return ResponseEntity.ok(brandingService.getAdminBranding());
    }

    @PutMapping("/api/admin/branding")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<AdminSeasonalBrandingResponse> updateBranding(
            @RequestBody SeasonalBrandingUpdateRequest request,
            Authentication authentication
    ) {
        UserEntity admin = requireAdmin(authentication);
        return ResponseEntity.ok(brandingService.updateBranding(request, admin));
    }

    @PostMapping("/api/admin/branding/reset")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<AdminSeasonalBrandingResponse> resetBranding(Authentication authentication) {
        UserEntity admin = requireAdmin(authentication);
        return ResponseEntity.ok(brandingService.resetToDefault(admin));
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
