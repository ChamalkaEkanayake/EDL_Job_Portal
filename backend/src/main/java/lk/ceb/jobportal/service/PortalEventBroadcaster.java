package lk.ceb.jobportal.service;

import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import lombok.extern.slf4j.Slf4j;
import org.postgresql.PGConnection;
import org.postgresql.PGNotification;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.Statement;

/**
 * Cross-instance real-time bridge built on PostgreSQL LISTEN/NOTIFY.
 *
 * Changes call {@link #publish}, which issues pg_notify (delivered on transaction commit).
 * Every running backend LISTENs on the same channel and forwards the signal to its own
 * SSE subscribers, so developers sharing one Neon database all receive each other's updates.
 */
@Slf4j
@Service
public class PortalEventBroadcaster {

    private static final String CHANNEL = "portal_events";

    private final JdbcTemplate jdbcTemplate;
    private final RealtimeEventHub hub;

    @Value("${spring.datasource.url}")
    private String url;
    @Value("${spring.datasource.username}")
    private String username;
    @Value("${spring.datasource.password}")
    private String password;

    private volatile boolean running = true;
    private Thread listenerThread;

    public PortalEventBroadcaster(JdbcTemplate jdbcTemplate, RealtimeEventHub hub) {
        this.jdbcTemplate = jdbcTemplate;
        this.hub = hub;
    }

    public void publish(String targetRole, String targetEmail) {
        String payload = (targetRole == null ? "" : targetRole.trim())
                + "|" + (targetEmail == null ? "" : targetEmail.trim().toLowerCase());
        try {
            jdbcTemplate.query("SELECT pg_notify(?, ?)", rs -> { }, CHANNEL, payload);
        } catch (Exception ex) {
            log.warn("Real-time publish failed, delivering locally only: {}", ex.getMessage());
            hub.dispatch(targetRole, targetEmail);
        }
    }

    @PostConstruct
    void startListener() {
        listenerThread = new Thread(this::listenLoop, "pg-notify-listener");
        listenerThread.setDaemon(true);
        listenerThread.start();
    }

    private void listenLoop() {
        while (running) {
            try (Connection conn = DriverManager.getConnection(url, username, password)) {
                try (Statement st = conn.createStatement()) {
                    st.execute("LISTEN " + CHANNEL);
                }
                PGConnection pg = conn.unwrap(PGConnection.class);
                log.info("Real-time listener connected (channel '{}').", CHANNEL);

                while (running) {
                    PGNotification[] notes = pg.getNotifications(25_000);
                    if (notes != null) {
                        for (PGNotification n : notes) {
                            handle(n.getParameter());
                        }
                    }
                    // Keep-alive / dead-connection detection
                    try (Statement st = conn.createStatement()) {
                        st.execute("SELECT 1");
                    }
                }
            } catch (Exception ex) {
                if (!running) return;
                log.warn("Real-time listener disconnected ({}). Retrying in 5s...", ex.getMessage());
                try {
                    Thread.sleep(5_000);
                } catch (InterruptedException ie) {
                    Thread.currentThread().interrupt();
                    return;
                }
            }
        }
    }

    private void handle(String parameter) {
        String param = parameter == null ? "" : parameter;
        int idx = param.indexOf('|');
        String role = idx >= 0 ? param.substring(0, idx) : param;
        String email = idx >= 0 ? param.substring(idx + 1) : "";
        hub.dispatch(role, email);
    }

    @PreDestroy
    void stop() {
        running = false;
        if (listenerThread != null) listenerThread.interrupt();
    }
}
