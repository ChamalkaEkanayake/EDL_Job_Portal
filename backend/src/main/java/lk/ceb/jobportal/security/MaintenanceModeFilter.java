package lk.ceb.jobportal.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lk.ceb.jobportal.dto.MaintenanceDtos.MaintenanceStatusResponse;
import lk.ceb.jobportal.service.MaintenanceService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.lang.NonNull;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Enforces HTTP 503 Service Unavailable for non-ADMIN API traffic while active maintenance
 * is enabled, leaving login, health, branding, and live maintenance SSE recovery streams open.
 */
@Component
@RequiredArgsConstructor
public class MaintenanceModeFilter extends OncePerRequestFilter {

    private final MaintenanceService maintenanceService;
    private final ObjectMapper objectMapper;

    @Override
    protected boolean shouldNotFilter(@NonNull HttpServletRequest request) {
        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
            return true;
        }
        String path = request.getRequestURI();
        if (path == null || !path.startsWith("/api/")) {
            return true;
        }
        return isAllowlistedPath(path);
    }

    @Override
    protected void doFilterInternal(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull FilterChain filterChain
    ) throws ServletException, IOException {
        if (!maintenanceService.isMaintenanceActiveNow()) {
            filterChain.doFilter(request, response);
            return;
        }

        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (isAdmin(auth)) {
            filterChain.doFilter(request, response);
            return;
        }

        MaintenanceStatusResponse status = maintenanceService.getStatus();
        response.setStatus(HttpStatus.SERVICE_UNAVAILABLE.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("status", HttpStatus.SERVICE_UNAVAILABLE.value());
        body.put("error", "Service Unavailable");
        body.put("code", "MAINTENANCE_MODE");
        body.put("message", status.message());
        body.put("scheduledEndAt", status.scheduledEndAt());
        body.put("serverNow", status.serverNow());

        objectMapper.writeValue(response.getWriter(), body);
    }

    private boolean isAllowlistedPath(String path) {
        return path.equals("/api/health")
                || path.equals("/api/auth/login")
                || path.equals("/api/auth/me")
                || path.equals("/api/portal/settings")
                || path.startsWith("/api/maintenance")
                || path.startsWith("/api/realtime")
                || path.startsWith("/api/theme")
                || path.startsWith("/api/branding")
                || path.startsWith("/api/push");
    }

    private boolean isAdmin(Authentication auth) {
        if (auth == null || !auth.isAuthenticated()) {
            return false;
        }
        for (GrantedAuthority authority : auth.getAuthorities()) {
            if ("ROLE_ADMIN".equals(authority.getAuthority())) {
                return true;
            }
        }
        return false;
    }
}
