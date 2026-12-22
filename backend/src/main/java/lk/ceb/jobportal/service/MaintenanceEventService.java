package lk.ceb.jobportal.service;

import jakarta.annotation.PreDestroy;
import lk.ceb.jobportal.dto.MaintenanceDtos.MaintenanceStatusResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.List;
import java.util.Objects;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;

/**
 * Maintains public Server-Sent Event streams for live system maintenance windows,
 * countdown synchronization, and automatic portal recovery across all connected users.
 */
@Slf4j
@Service
public class MaintenanceEventService {

    private final List<SseEmitter> subscribers = new CopyOnWriteArrayList<>();
    private final AtomicReference<String> lastBroadcastKey = new AtomicReference<>("");
    private final ScheduledExecutorService heartbeat = Executors.newSingleThreadScheduledExecutor(r -> {
        Thread t = new Thread(r, "maintenance-sse-heartbeat");
        t.setDaemon(true);
        return t;
    });

    public MaintenanceEventService() {
        heartbeat.scheduleAtFixedRate(this::sendHeartbeat, 20, 20, TimeUnit.SECONDS);
    }

    public SseEmitter subscribe(MaintenanceStatusResponse initialStatus) {
        SseEmitter emitter = new SseEmitter(0L);
        subscribers.add(emitter);

        Runnable cleanup = () -> subscribers.remove(emitter);
        emitter.onCompletion(cleanup);
        emitter.onTimeout(cleanup);
        emitter.onError(e -> cleanup.run());

        try {
            emitter.send(SseEmitter.event()
                    .name("maintenance-update")
                    .data(initialStatus, MediaType.APPLICATION_JSON));
        } catch (IOException ex) {
            cleanup.run();
        }
        return emitter;
    }

    public void broadcast(MaintenanceStatusResponse response) {
        if (response == null) {
            return;
        }
        String key = String.join("|",
                Objects.toString(response.state(), ""),
                Boolean.toString(response.maintenanceMode()),
                Boolean.toString(response.scheduled()),
                Boolean.toString(response.showBanner()),
                Objects.toString(response.message(), ""),
                Objects.toString(response.scheduledStartAt(), ""),
                Objects.toString(response.scheduledEndAt(), ""),
                Objects.toString(response.updatedAt(), "")
        );
        if (key.equals(lastBroadcastKey.getAndSet(key))) {
            return;
        }
        for (SseEmitter emitter : subscribers) {
            try {
                emitter.send(SseEmitter.event()
                        .name("maintenance-update")
                        .data(response, MediaType.APPLICATION_JSON));
            } catch (Exception ex) {
                removeAndComplete(emitter);
            }
        }
    }

    public int subscriberCount() {
        return subscribers.size();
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
            // ignored
        }
    }

    @PreDestroy
    void shutdown() {
        heartbeat.shutdownNow();
        for (SseEmitter emitter : subscribers) {
            try {
                emitter.complete();
            } catch (Exception ignored) {
                // ignored
            }
        }
        subscribers.clear();
    }
}
