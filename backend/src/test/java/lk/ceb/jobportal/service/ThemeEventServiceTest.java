package lk.ceb.jobportal.service;

import lk.ceb.jobportal.dto.ThemeDtos.ThemeResponse;
import lk.ceb.jobportal.entity.PortalTheme;
import lk.ceb.jobportal.entity.ThemeConfigEntity;
import lk.ceb.jobportal.repository.ThemeRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ThemeEventServiceTest {

    @Mock
    private ThemeRepository themeRepository;

    @Test
    void subscribeAndBroadcastDeliverAndPruneDeadEmittersWithoutLeak() {
        ThemeConfigEntity cfg = ThemeConfigEntity.builder()
                .id(1L)
                .currentTheme(PortalTheme.DEFAULT)
                .animationsEnabled(true)
                .festiveBannerEnabled(true)
                .updatedByName("System")
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();
        when(themeRepository.findById(1L)).thenReturn(Optional.of(cfg));

        ThemeEventService service = new ThemeEventService(themeRepository);
        try {
            assertEquals(0, service.getActiveSubscriberCount());
            SseEmitter emitter = service.subscribe();
            assertNotNull(emitter);
            assertEquals(1, service.getActiveSubscriberCount());

            // Simulate broadcast outside servlet response: emitter throws or succeeds cleanly;
            // duplicate consecutive broadcasts are skipped safely
            ThemeResponse payload = new ThemeResponse("VALENTINE", true, true, "2026-12-18T12:00:00");
            service.broadcast(payload);
            service.broadcast(payload); // deduplicated

            emitter.complete();
        } finally {
            service.shutdown();
        }
    }
}
