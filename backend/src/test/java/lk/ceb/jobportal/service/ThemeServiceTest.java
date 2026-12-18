package lk.ceb.jobportal.service;

import lk.ceb.jobportal.dto.ThemeDtos.*;
import lk.ceb.jobportal.entity.*;
import lk.ceb.jobportal.repository.ThemeChangeHistoryRepository;
import lk.ceb.jobportal.repository.ThemeRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ThemeServiceTest {

    @Mock
    private ThemeRepository themeRepository;
    @Mock
    private ThemeChangeHistoryRepository historyRepository;
    @Mock
    private PortalMapperService mapper;
    @Mock
    private PortalEventBroadcaster eventBroadcaster;
    @Mock
    private ThemeEventService themeEventService;

    private ThemeService themeService;
    private ThemeConfigEntity singleton;
    private UserEntity adminUser;

    @BeforeEach
    void setUp() {
        themeService = new ThemeService(
                themeRepository,
                historyRepository,
                mapper,
                eventBroadcaster,
                themeEventService
        );
        singleton = ThemeConfigEntity.builder()
                .id(1L)
                .currentTheme(PortalTheme.DEFAULT)
                .animationsEnabled(true)
                .festiveBannerEnabled(true)
                .autoSeasonalEnabled(false)
                .updatedByName("System")
                .createdAt(LocalDateTime.now().minusDays(1))
                .updatedAt(LocalDateTime.now().minusHours(1))
                .build();

        adminUser = UserEntity.builder()
                .id(99L)
                .name("Admin User")
                .email("admin@edl.lk")
                .role(UserRole.ADMIN)
                .status("Active")
                .build();
    }

    @Test
    void portalThemeSupportsAllTenValuesAndRejectsUnknown() {
        assertEquals(10, PortalTheme.values().length);
        assertEquals(PortalTheme.AVURUDU, PortalTheme.fromString("avurudu"));
        assertEquals(PortalTheme.NEW_YEAR, PortalTheme.fromString("new-year"));
        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> PortalTheme.fromString("NON_EXISTENT_THEME")
        );
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
    }

    @Test
    void applyThemeUpdatesSingletonClearsScheduleAndBroadcasts() {
        singleton.setScheduledTheme(PortalTheme.CHRISTMAS);
        singleton.setScheduledActivateAt(LocalDateTime.now().plusDays(3));

        when(themeRepository.findSingletonForUpdate()).thenReturn(Optional.of(singleton));
        when(themeRepository.findById(1L)).thenReturn(Optional.of(singleton));
        when(themeRepository.saveAndFlush(any(ThemeConfigEntity.class))).thenAnswer(inv -> inv.getArgument(0));
        when(historyRepository.findTop30ByOrderByChangedAtDescIdDesc()).thenReturn(List.of());

        AdminThemeResponse response = themeService.applyTheme(
                new ThemeUpdateRequest("EID", true, true, "Eid greetings"),
                adminUser
        );

        assertEquals("EID", response.currentTheme());
        assertNull(singleton.getScheduledTheme());
        assertNull(singleton.getScheduledActivateAt());
        verify(historyRepository).save(any(ThemeChangeHistoryEntity.class));
        verify(mapper).appendAudit(eq("Admin User"), eq("ADMIN"), eq("Applied Global Theme"), eq("EID"), eq("SYSTEM"), eq("INFO"), anyString());
        verify(themeEventService).broadcast(any(ThemeResponse.class));
        verify(eventBroadcaster).publishThemeEvent();
    }

    @Test
    void updateSettingsRejectsPastScheduleTimestamp() {
        when(themeRepository.findSingletonForUpdate()).thenReturn(Optional.of(singleton));

        String pastIso = LocalDateTime.now().minusHours(2).withNano(0).toString();
        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> themeService.updateSettings(
                        new ThemeSettingsUpdateRequest(null, null, null, "CHRISTMAS", pastIso),
                        adminUser
                )
        );
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
    }

    @Test
    void scheduledActivationTransitionsDueTheme() {
        singleton.setScheduledTheme(PortalTheme.MONSOON);
        singleton.setScheduledActivateAt(LocalDateTime.now().minusMinutes(1));

        when(themeRepository.findSingletonForUpdate()).thenReturn(Optional.of(singleton));
        when(themeRepository.saveAndFlush(any(ThemeConfigEntity.class))).thenAnswer(inv -> inv.getArgument(0));

        themeService.processScheduledThemeActivation();

        assertEquals(PortalTheme.MONSOON, singleton.getCurrentTheme());
        assertNull(singleton.getScheduledTheme());
        assertNull(singleton.getScheduledActivateAt());

        ArgumentCaptor<ThemeChangeHistoryEntity> histCaptor = ArgumentCaptor.forClass(ThemeChangeHistoryEntity.class);
        verify(historyRepository).save(histCaptor.capture());
        assertEquals(PortalTheme.DEFAULT, histCaptor.getValue().getPreviousTheme());
        assertEquals(PortalTheme.MONSOON, histCaptor.getValue().getNewTheme());
        verify(themeEventService).broadcast(any(ThemeResponse.class));
    }

    @Test
    void resetRestoresDefaultTheme() {
        singleton.setCurrentTheme(PortalTheme.HALLOWEEN);
        singleton.setAnimationsEnabled(false);

        when(themeRepository.findSingletonForUpdate()).thenReturn(Optional.of(singleton));
        when(themeRepository.findById(1L)).thenReturn(Optional.of(singleton));
        when(themeRepository.saveAndFlush(any(ThemeConfigEntity.class))).thenAnswer(inv -> inv.getArgument(0));
        when(historyRepository.findTop30ByOrderByChangedAtDescIdDesc()).thenReturn(List.of());

        AdminThemeResponse reset = themeService.resetToDefault(adminUser);

        assertEquals("DEFAULT", reset.currentTheme());
        assertTrue(reset.animationsEnabled());
        assertTrue(reset.festiveBannerEnabled());
    }
}
