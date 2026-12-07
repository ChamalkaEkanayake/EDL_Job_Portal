package lk.ceb.jobportal.controller;

import jakarta.validation.Valid;
import lk.ceb.jobportal.dto.PushDtos.*;
import lk.ceb.jobportal.service.FcmPushService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/push")
@RequiredArgsConstructor
public class PushNotificationController {

    private final FcmPushService fcmPushService;

    @GetMapping("/status")
    public ResponseEntity<PushStatusResponse> status() {
        return ResponseEntity.ok(fcmPushService.getStatus());
    }

    @PostMapping("/register")
    public ResponseEntity<Map<String, String>> registerToken(
            @Valid @RequestBody RegisterTokenRequest request
    ) {
        fcmPushService.registerToken(request);
        return ResponseEntity.ok(Map.of("message", "FCM token registered"));
    }

    @PostMapping("/unregister")
    public ResponseEntity<Map<String, String>> unregisterToken(
            @Valid @RequestBody UnregisterTokenRequest request
    ) {
        fcmPushService.unregisterToken(request.token());
        return ResponseEntity.ok(Map.of("message", "FCM token removed"));
    }

    @PostMapping("/send")
    public ResponseEntity<SendPushResponse> sendPush(
            @Valid @RequestBody SendPushRequest request
    ) {
        return ResponseEntity.ok(fcmPushService.sendPush(request));
    }

    @PostMapping("/test")
    public ResponseEntity<SendPushResponse> sendTestPush(
            @RequestParam(required = false) String targetEmail,
            @RequestParam(required = false) String targetRole
    ) {
        SendPushRequest testReq = new SendPushRequest(
                targetEmail,
                targetRole,
                "EDL Job Portal Push Active",
                "Firebase Cloud Messaging push notifications are working on this browser!",
                "/applicant/vacancies"
        );
        return ResponseEntity.ok(fcmPushService.sendPush(testReq));
    }
}
