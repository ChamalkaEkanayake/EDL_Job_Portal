package lk.ceb.jobportal.controller;

import lk.ceb.jobportal.dto.ThemeDtos.AdminThemeResponse;
import lk.ceb.jobportal.dto.ThemeDtos.ThemeResponse;
import lk.ceb.jobportal.entity.UserEntity;
import lk.ceb.jobportal.entity.UserRole;
import lk.ceb.jobportal.repository.UserRepository;
import lk.ceb.jobportal.security.CustomUserDetailsService;
import lk.ceb.jobportal.security.JwtAuthenticationFilter;
import lk.ceb.jobportal.security.JwtService;
import lk.ceb.jobportal.security.SecurityConfig;
import lk.ceb.jobportal.service.ThemeEventService;
import lk.ceb.jobportal.service.ThemeService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(ThemeController.class)
@Import({SecurityConfig.class, JwtAuthenticationFilter.class})
class ThemeControllerWebMvcTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ThemeService themeService;
    @MockitoBean
    private ThemeEventService themeEventService;
    @MockitoBean
    private UserRepository userRepository;
    @MockitoBean
    private JwtService jwtService;
    @MockitoBean
    private CustomUserDetailsService customUserDetailsService;

    @Test
    void publicEndpointsAreAccessibleWithoutAuth() throws Exception {
        when(themeService.getPublicTheme()).thenReturn(
                new ThemeResponse("CHRISTMAS", true, true, "2026-12-18T12:00:00")
        );
        when(themeEventService.subscribe()).thenReturn(new SseEmitter(0L));

        mockMvc.perform(get("/api/theme"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.currentTheme").value("CHRISTMAS"));

        mockMvc.perform(get("/api/theme/events"))
                .andExpect(status().isOk());
    }

    @Test
    void unauthenticatedUserCannotModifyTheme() throws Exception {
        mockMvc.perform(post("/api/admin/theme")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"theme\":\"DARK\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "applicant@edl.lk", roles = "APPLICANT")
    void applicantCannotAccessOrModifyAdminTheme() throws Exception {
        mockMvc.perform(get("/api/admin/theme"))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/admin/theme")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"theme\":\"DARK\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/admin/theme/reset"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "hr@edl.lk", roles = "HR")
    void hrStaffCannotModifyAdminTheme() throws Exception {
        mockMvc.perform(patch("/api/admin/theme/settings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"animationsEnabled\":false}"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "admin@edl.lk", roles = "ADMIN")
    void adminCanReadAndApplyTheme() throws Exception {
        UserEntity admin = UserEntity.builder()
                .id(4L)
                .name("Chaminda Rathnayake")
                .email("admin@edl.lk")
                .role(UserRole.ADMIN)
                .status("Active")
                .build();
        when(userRepository.findByEmailIgnoreCase("admin@edl.lk")).thenReturn(Optional.of(admin));
        when(themeService.applyTheme(any(), any())).thenReturn(
                new AdminThemeResponse("AVURUDU", true, true, null, null, false, "Chaminda Rathnayake", "2026-12-18 12:00", List.of())
        );

        mockMvc.perform(post("/api/admin/theme")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"theme\":\"AVURUDU\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.currentTheme").value("AVURUDU"));
    }
}
