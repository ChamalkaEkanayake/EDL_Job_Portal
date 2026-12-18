package lk.ceb.jobportal.service;

import jakarta.annotation.PreDestroy;
import lk.ceb.jobportal.dto.ThemeDtos.ThemeResponse;
import lk.ceb.jobportal.entity.PortalTheme;
import lk.ceb.jobportal.entity.ThemeConfigEntity;
import lk.ceb.jobportal.repository.ThemeRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;

/**
 * Maintains public SSE streams for live global theme synchronization across all visitors
 * and logged-in portals without requiring page refreshes.
 */
@Slf4j
@Service
public class ThemeEventService {

    private final List<SseEmitter> subscribers = new CopyOnWriteArrayList<>();
    private final ThemeRepository themeRepository;
    private final AtomicReference<String> lastBroadcastKey = new AtomicReference<>("");
    private final ScheduledExecutorService heartbeat = Executors.newSingleThreadScheduledExecutor(r -> {
        Thread t = new Thread(r, "theme-sse-heartbeat");
        t.setDaemon(true);
        return t;
    });

    public ThemeEventService(ThemeRepository themeRepository) {
        this.themeRepository = themeRepository;
        heartbeat.scheduleAtFixedRate(this::sendHeartbeat, 20, 20, TimeUnit.SECONDS);
    }

    public SseEmitter subscribe() {
        SseEmitter emitter = new SseEmitter(0L);
        subscribers.add(emitter);

        Runnable cleanup = () -> subscribers.remove(emitter);
        emitter.onCompletion(cleanup);
        emitter.onTimeout(cleanup);
        emitter.onError(e -> cleanup.run());

        try {
            ThemeResponse current = readCurrentPublicTheme();
            emitter.send(SseEmitter.event()
                    .name("theme-update")
                    .data(current, MediaType.APPLICATION_JSON));
        } catch (IOException ex) {
            cleanup.run();
        }
        return emitter;
    }

    public void broadcastLatest() {
        if (subscribers.isEmpty()) {
            return;
        }
        broadcast(readCurrentPublicTheme());
    }

    public void broadcast(ThemeResponse themeResponse) {
        String tsPrefix = themeResponse.updatedAt() != null && themeResponse.updatedAt().length() >= 19
                ? themeResponse.updatedAt().substring(0, 19)
                : String.valueOf(themeResponse.updatedAt());
        String key = themeResponse.currentTheme() + "|"
                + themeResponse.animationsEnabled() + "|"
                + themeResponse.festiveBannerEnabled() + "|"
                + tsPrefix;
        if (key.equals(lastBroadcastKey.getAndSet(key))) {
            return;
        }
        for (SseEmitter emitter : subscribers) {
            try {
                emitter.send(SseEmitter.event()
                        .name("theme-update")
                        .data(themeResponse, MediaType.APPLICATION_JSON));
            } catch (Exception ex) {
                removeAndComplete(emitter);
            }
        }
    }

    private ThemeResponse readCurrentPublicTheme() {
        ThemeConfigEntity cfg = themeRepository.findById(1L).orElse(null);
        if (cfg == null) {
            return new ThemeResponse(PortalTheme.DEFAULT.name(), true, true, "");
        }
        return new ThemeResponse(
                cfg.getCurrentTheme().name(),
                Boolean.TRUE.equals(cfg.getAnimationsEnabled()),
                Boolean.TRUE.equals(cfg.getFestiveBannerEnabled()),
                cfg.getUpdatedAt() != null ? cfg.getUpdatedAt().toString() : ""
        );
    }

    private void sendHeartbeat() {
        for (SseEmitter emitter : subscribers) {
            try {
                emitter.send(SseEmitter.event().comment("ping"));
            } catch (Exception ex) {
                removeAndComplete(emitter);
            }
        }
    }

    public int getActiveSubscriberCount() {
        return subscribers.size();
    }

    private void removeAndComplete(SseEmitter emitter) {
        subscribers.remove(emitter);
        try {
            emitter.complete();
        } catch (Exception ignored) {
        }
    }

    @PreDestroy
    void shutdown() {
        heartbeat.shutdownNow();
        subscribers.forEach(emitter -> {
            try {
                emitter.complete();
            } catch (Exception ignored) {
            }
        });
    }
}
