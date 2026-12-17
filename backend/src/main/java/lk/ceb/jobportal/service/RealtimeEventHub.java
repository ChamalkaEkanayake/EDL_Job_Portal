package lk.ceb.jobportal.service;

import jakarta.annotation.PreDestroy;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

/**
 * Keeps the open Server-Sent-Event connections of this backend instance and
 * pushes a lightweight "portal-update" signal to the users a change targets.
 * The browser reacts by re-syncing its portal data.
 */
@Slf4j
@Service
public class RealtimeEventHub {

    private record Subscriber(String email, String role, SseEmitter emitter) {}

    private final List<Subscriber> subscribers = new CopyOnWriteArrayList<>();
    private final ScheduledExecutorService heartbeat = Executors.newSingleThreadScheduledExecutor(r -> {
        Thread t = new Thread(r, "sse-heartbeat");
        t.setDaemon(true);
        return t;
    });

    public RealtimeEventHub() {
        heartbeat.scheduleAtFixedRate(this::sendHeartbeat, 20, 20, TimeUnit.SECONDS);
    }

    public SseEmitter subscribe(String email, String role) {
        SseEmitter emitter = new SseEmitter(0L); // no timeout, client reconnects if needed
        Subscriber sub = new Subscriber(email.trim().toLowerCase(), role, emitter);
        subscribers.add(sub);

        Runnable cleanup = () -> subscribers.remove(sub);
        emitter.onCompletion(cleanup);
        emitter.onTimeout(cleanup);
        emitter.onError(e -> cleanup.run());

        try {
            emitter.send(SseEmitter.event().name("connected").data("ok"));
        } catch (IOException e) {
            cleanup.run();
        }
        return emitter;
    }

    /** Deliver an update signal. A blank email targets a whole role; both blank targets everyone. */
    public void dispatch(String targetRole, String targetEmail) {
        String email = targetEmail == null ? "" : targetEmail.trim().toLowerCase();
        String role = targetRole == null ? "" : targetRole.trim();

        for (Subscriber sub : subscribers) {
            boolean match = !email.isEmpty()
                    ? sub.email().equals(email)
                    : role.isEmpty() || sub.role().equalsIgnoreCase(role);
            if (!match) continue;
            try {
                sub.emitter().send(SseEmitter.event().name("portal-update").data("sync"));
            } catch (Exception e) {
                subscribers.remove(sub);
            }
        }
    }

    private void sendHeartbeat() {
        for (Subscriber sub : subscribers) {
            try {
                sub.emitter().send(SseEmitter.event().comment("ping"));
            } catch (Exception e) {
                subscribers.remove(sub);
            }
        }
    }

    @PreDestroy
    void shutdown() {
        heartbeat.shutdownNow();
        subscribers.forEach(s -> {
            try { s.emitter().complete(); } catch (Exception ignored) { }
        });
    }
}
