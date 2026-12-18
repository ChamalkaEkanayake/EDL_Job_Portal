package lk.ceb.jobportal.controller;

import lk.ceb.jobportal.dto.ThemeDtos.*;
import lk.ceb.jobportal.entity.UserEntity;
import lk.ceb.jobportal.entity.UserRole;
import lk.ceb.jobportal.repository.UserRepository;
import lk.ceb.jobportal.service.ThemeEventService;
import lk.ceb.jobportal.service.ThemeService;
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
public class ThemeController {

    private final ThemeService themeService;
    private final ThemeEventService themeEventService;
    private final UserRepository userRepository;

    @GetMapping("/api/theme")
    public ResponseEntity<ThemeResponse> getPublicTheme() {
        return ResponseEntity.ok(themeService.getPublicTheme());
    }

    @GetMapping(value = "/api/theme/events", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter streamThemeEvents() {
        return themeEventService.subscribe();
    }

    @GetMapping("/api/admin/theme")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<AdminThemeResponse> getAdminThemeConfig(Authentication authentication) {
        requireAdmin(authentication);
        return ResponseEntity.ok(themeService.getAdminThemeConfig());
    }

    @PostMapping("/api/admin/theme")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<AdminThemeResponse> applyTheme(
            @RequestBody ThemeUpdateRequest request,
            Authentication authentication
    ) {
        UserEntity admin = requireAdmin(authentication);
        return ResponseEntity.ok(themeService.applyTheme(request, admin));
    }

    @PatchMapping("/api/admin/theme/settings")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<AdminThemeResponse> updateThemeSettings(
            @RequestBody ThemeSettingsUpdateRequest request,
            Authentication authentication
    ) {
        UserEntity admin = requireAdmin(authentication);
        return ResponseEntity.ok(themeService.updateSettings(request, admin));
    }

    @PostMapping("/api/admin/theme/reset")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<AdminThemeResponse> resetTheme(Authentication authentication) {
        UserEntity admin = requireAdmin(authentication);
        return ResponseEntity.ok(themeService.resetToDefault(admin));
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
