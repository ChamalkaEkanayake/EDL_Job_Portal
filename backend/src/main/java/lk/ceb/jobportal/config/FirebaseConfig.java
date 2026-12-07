package lk.ceb.jobportal.config;

import com.google.auth.oauth2.GoogleCredentials;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

@Slf4j
@Configuration
public class FirebaseConfig {

    @Value("${app.firebase.enabled:true}")
    private boolean firebaseEnabled;

    @Value("${app.firebase.credentials-path:./firebase-service-account.json}")
    private String credentialsPath;

    @PostConstruct
    public void initFirebase() {
        if (!firebaseEnabled) {
            log.info("Firebase Cloud Messaging initialization is disabled by configuration.");
            return;
        }

        if (!FirebaseApp.getApps().isEmpty()) {
            return;
        }

        Path resolvedPath = resolveCredentialsPath();
        if (resolvedPath == null) {
            log.warn("Firebase credentials file not found at '{}'. FCM push delivery will remain inactive.", credentialsPath);
            return;
        }

        try (InputStream serviceAccount = Files.newInputStream(resolvedPath)) {
            FirebaseOptions options = FirebaseOptions.builder()
                    .setCredentials(GoogleCredentials.fromStream(serviceAccount))
                    .build();
            FirebaseApp.initializeApp(options);
            log.info("Firebase Admin SDK initialized successfully from '{}'.", resolvedPath.toAbsolutePath());
        } catch (IOException ex) {
            log.error("Failed to initialize Firebase Admin SDK from '{}': {}", resolvedPath, ex.getMessage());
        }
    }

    private Path resolveCredentialsPath() {
        List<Path> candidates = List.of(
                Path.of(credentialsPath),
                Path.of("backend", "firebase-service-account.json"),
                Path.of("firebase-service-account.json")
        );
        return candidates.stream()
                .filter(p -> Files.exists(p) && Files.isRegularFile(p))
                .findFirst()
                .orElse(null);
    }
}
