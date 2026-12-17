package lk.ceb.jobportal.service;

import com.google.firebase.FirebaseApp;
import com.google.firebase.messaging.FirebaseMessaging;
import com.google.firebase.messaging.FirebaseMessagingException;
import com.google.firebase.messaging.Message;
import com.google.firebase.messaging.MessagingErrorCode;
import com.google.firebase.messaging.WebpushConfig;
import lk.ceb.jobportal.dto.PushDtos.*;
import lk.ceb.jobportal.entity.FcmTokenEntity;
import lk.ceb.jobportal.repository.FcmTokenRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class FcmPushService {

    private final FcmTokenRepository tokenRepository;

    public boolean isFirebaseReady() {
        return !FirebaseApp.getApps().isEmpty();
    }

    public PushStatusResponse getStatus() {
        return new PushStatusResponse(isFirebaseReady(), tokenRepository.count());
    }

    @Transactional
    public void registerToken(RegisterTokenRequest request) {
        String normalizedEmail = request.userEmail().trim().toLowerCase();
        String role = (request.userRole() == null || request.userRole().isBlank())
                ? "APPLICANT"
                : request.userRole().trim().toUpperCase();

        FcmTokenEntity entity = tokenRepository.findByToken(request.token().trim())
                .map(existing -> {
                    existing.setUserEmail(normalizedEmail);
                    existing.setUserRole(role);
                    existing.setDeviceLabel(request.deviceLabel());
                    return existing;
                })
                .orElseGet(() -> FcmTokenEntity.builder()
                        .userEmail(normalizedEmail)
                        .userRole(role)
                        .token(request.token().trim())
                        .deviceLabel(request.deviceLabel())
                        .build());

        tokenRepository.save(entity);
    }

    @Transactional
    public void unregisterToken(String token) {
        if (token != null && !token.isBlank()) {
            tokenRepository.deleteByToken(token.trim());
        }
    }

    @Transactional
    public SendPushResponse sendPush(SendPushRequest request) {
        List<FcmTokenEntity> targets = resolveTargetTokens(request.targetEmail(), request.targetRole());
        if (targets.isEmpty()) {
            return new SendPushResponse(0, 0, 0, "No registered browser FCM tokens matched the target.");
        }

        if (!isFirebaseReady()) {
            return new SendPushResponse(
                    targets.size(),
                    0,
                    0,
                    "Firebase Admin SDK is not initialized. Check firebase-service-account.json."
            );
        }

        String actionPath = (request.actionPath() != null && !request.actionPath().isBlank())
                ? request.actionPath().trim()
                : "/applicant/dashboard";

        int delivered = 0;
        int pruned = 0;
        FirebaseMessaging messaging = FirebaseMessaging.getInstance();

        for (FcmTokenEntity target : targets) {
            Message msg = Message.builder()
                    .setToken(target.getToken())
                    // Data-only message: the service worker renders a branded "EDL Job Portal" notification
                    .putAllData(Map.of(
                            "title", request.title(),
                            "body", request.body(),
                            "actionPath", actionPath
                    ))
                    .setWebpushConfig(WebpushConfig.builder()
                            .putHeader("Urgency", "high")
                            .putHeader("TTL", "86400")
                            .build())
                    .build();

            try {
                messaging.send(msg);
                delivered++;
            } catch (FirebaseMessagingException ex) {
                MessagingErrorCode code = ex.getMessagingErrorCode();
                if (code == MessagingErrorCode.UNREGISTERED || code == MessagingErrorCode.INVALID_ARGUMENT) {
                    tokenRepository.delete(target);
                    pruned++;
                }
                log.warn("FCM send failed for {}: {} ({})", target.getUserEmail(), ex.getMessage(), code);
            }
        }

        return new SendPushResponse(
                targets.size(),
                delivered,
                pruned,
                "Processed " + targets.size() + " token(s): delivered " + delivered + ", pruned " + pruned + "."
        );
    }

    private List<FcmTokenEntity> resolveTargetTokens(String targetEmail, String targetRole) {
        if (targetEmail != null && !targetEmail.isBlank()) {
            return tokenRepository.findByUserEmailIgnoreCase(targetEmail.trim());
        }
        if (targetRole != null && !targetRole.isBlank()) {
            return tokenRepository.findByUserRoleIgnoreCase(targetRole.trim());
        }
        return tokenRepository.findAll();
    }
}
