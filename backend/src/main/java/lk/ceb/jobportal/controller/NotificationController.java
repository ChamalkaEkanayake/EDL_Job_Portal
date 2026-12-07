package lk.ceb.jobportal.controller;

import lk.ceb.jobportal.dto.PortalDtos.CreateNotificationRequest;
import lk.ceb.jobportal.dto.PortalDtos.PortalNotificationDto;
import lk.ceb.jobportal.entity.NotificationEntity;
import lk.ceb.jobportal.entity.UserEntity;
import lk.ceb.jobportal.repository.NotificationRepository;
import lk.ceb.jobportal.repository.UserRepository;
import lk.ceb.jobportal.service.PortalMapperService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final PortalMapperService mapper;

    @GetMapping
    public ResponseEntity<List<PortalNotificationDto>> list(Authentication authentication) {
        UserEntity user = requireUser(authentication);
        String role = user.getRole().name();
        String email = user.getEmail().trim().toLowerCase();

        List<PortalNotificationDto> rows = notificationRepository.findAllByOrderByCreatedAtDescIdDesc()
                .stream()
                .filter(n -> role.equalsIgnoreCase(n.getTargetRole())
                        && (n.getTargetEmail() == null || n.getTargetEmail().equalsIgnoreCase(email)))
                .map(mapper::toNotificationDto)
                .toList();

        return ResponseEntity.ok(rows);
    }

    @PostMapping
    @Transactional
    public ResponseEntity<PortalNotificationDto> create(@RequestBody CreateNotificationRequest req) {
        NotificationEntity saved = mapper.pushPortalNotification(
                req.targetRole(),
                req.targetEmail(),
                req.title(),
                req.category(),
                req.statusTag(),
                req.actionRequired(),
                req.actionPath()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(mapper.toNotificationDto(saved));
    }

    @PatchMapping("/{id}/read")
    @Transactional
    public ResponseEntity<Map<String, String>> markRead(@PathVariable Long id) {
        notificationRepository.findById(id).ifPresent(n -> {
            n.setIsRead(true);
            notificationRepository.save(n);
        });
        return ResponseEntity.ok(Map.of("message", "Marked read"));
    }

    @PatchMapping("/read-all")
    @Transactional
    public ResponseEntity<Map<String, String>> markAllRead(Authentication authentication) {
        UserEntity user = requireUser(authentication);
        String role = user.getRole().name();
        String email = user.getEmail().trim().toLowerCase();

        List<NotificationEntity> matching = notificationRepository.findAllByOrderByCreatedAtDescIdDesc()
                .stream()
                .filter(n -> role.equalsIgnoreCase(n.getTargetRole())
                        && (n.getTargetEmail() == null || n.getTargetEmail().equalsIgnoreCase(email)))
                .peek(n -> n.setIsRead(true))
                .toList();

        notificationRepository.saveAll(matching);
        return ResponseEntity.ok(Map.of("message", "All marked read"));
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<Map<String, String>> remove(@PathVariable Long id) {
        notificationRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Removed"));
    }

    @DeleteMapping
    @Transactional
    public ResponseEntity<Map<String, String>> clearAll(Authentication authentication) {
        UserEntity user = requireUser(authentication);
        String role = user.getRole().name();
        String email = user.getEmail().trim().toLowerCase();

        List<NotificationEntity> matching = notificationRepository.findAllByOrderByCreatedAtDescIdDesc()
                .stream()
                .filter(n -> role.equalsIgnoreCase(n.getTargetRole())
                        && (n.getTargetEmail() == null || n.getTargetEmail().equalsIgnoreCase(email)))
                .toList();

        notificationRepository.deleteAll(matching);
        return ResponseEntity.ok(Map.of("message", "Cleared"));
    }

    private UserEntity requireUser(Authentication auth) {
        return userRepository.findByEmailIgnoreCase(auth.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
    }
}
