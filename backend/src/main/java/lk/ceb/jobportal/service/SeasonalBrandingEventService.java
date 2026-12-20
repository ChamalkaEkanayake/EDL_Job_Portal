package lk.ceb.jobportal.service;

import jakarta.annotation.PreDestroy;
import lk.ceb.jobportal.dto.SeasonalBrandingDtos.SeasonalBrandingResponse;
import lk.ceb.jobportal.entity.SeasonalBrandPreset;
import lk.ceb.jobportal.entity.SeasonalBrandingConfigEntity;
import lk.ceb.jobportal.repository.SeasonalBrandingRepository;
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
 * Maintains public SSE streams for live enterprise seasonal logo and chatbot branding updates.
 */
@Slf4j
@Service
public class SeasonalBrandingEventService {

    private final List<SseEmitter> subscribers = new CopyOnWriteArrayList<>();
    private final SeasonalBrandingRepository brandingRepository;
    private final AtomicReference<String> lastBroadcastKey = new AtomicReference<>("");
    private final ScheduledExecutorService heartbeat = Executors.newSingleThreadScheduledExecutor(r -> {
        Thread t = new Thread(r, "branding-sse-heartbeat");
        t.setDaemon(true);
        return t;
    });

    public SeasonalBrandingEventService(SeasonalBrandingRepository brandingRepository) {
        this.brandingRepository = brandingRepository;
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
            SeasonalBrandingResponse current = readCurrentPublicBranding();
            emitter.send(SseEmitter.event()
                    .name("branding-update")
                    .data(current, MediaType.APPLICATION_JSON));
        } catch (IOException ex) {
            cleanup.run();
        }
        return emitter;
    }

    public void broadcast(SeasonalBrandingResponse response) {
        String key = response.activePreset() + "|"
                + response.logoOrnamentEnabled() + "|"
                + response.chatbotOrnamentEnabled() + "|"
                + response.greetingPillEnabled() + "|"
                + String.valueOf(response.customGreeting()) + "|"
                + String.valueOf(response.updatedAt());
        if (key.equals(lastBroadcastKey.getAndSet(key))) {
            return;
        }
        for (SseEmitter emitter : subscribers) {
            try {
                emitter.send(SseEmitter.event()
                        .name("branding-update")
                        .data(response, MediaType.APPLICATION_JSON));
            } catch (Exception ex) {
                removeAndComplete(emitter);
            }
        }
    }

    private SeasonalBrandingResponse readCurrentPublicBranding() {
        SeasonalBrandingConfigEntity cfg = brandingRepository.findById(1L).orElse(null);
        if (cfg == null) {
            return new SeasonalBrandingResponse(
                    SeasonalBrandPreset.DEFAULT.name(),
                    true,
                    true,
                    true,
                    "",
                    ""
            );
        }
        return new SeasonalBrandingResponse(
                cfg.getActivePreset().name(),
                Boolean.TRUE.equals(cfg.getLogoOrnamentEnabled()),
                Boolean.TRUE.equals(cfg.getChatbotOrnamentEnabled()),
                Boolean.TRUE.equals(cfg.getGreetingPillEnabled()),
                cfg.getCustomGreeting() != null ? cfg.getCustomGreeting() : "",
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
        subscribers.clear();
    }
}
