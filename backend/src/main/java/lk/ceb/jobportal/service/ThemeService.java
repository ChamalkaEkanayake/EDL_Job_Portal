package lk.ceb.jobportal.service;

import lk.ceb.jobportal.dto.ThemeDtos.*;
import lk.ceb.jobportal.entity.PortalTheme;
import lk.ceb.jobportal.entity.ThemeChangeHistoryEntity;
import lk.ceb.jobportal.entity.ThemeConfigEntity;
import lk.ceb.jobportal.entity.UserEntity;
import lk.ceb.jobportal.repository.ThemeChangeHistoryRepository;
import lk.ceb.jobportal.repository.ThemeRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class ThemeService {

    private static final DateTimeFormatter DISPLAY_DT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    private final ThemeRepository themeRepository;
    private final ThemeChangeHistoryRepository historyRepository;
    private final PortalMapperService mapper;
    private final PortalEventBroadcaster eventBroadcaster;
    private final ThemeEventService themeEventService;

    @Transactional
    public ThemeResponse getPublicTheme() {
        ThemeConfigEntity cfg = getOrCreateSingletonReadWrite();
        return toPublicResponse(cfg);
    }

    @Transactional
    public AdminThemeResponse getAdminThemeConfig() {
        ThemeConfigEntity cfg = getOrCreateSingletonReadWrite();
        List<ThemeHistoryDto> history = historyRepository.findTop30ByOrderByChangedAtDescIdDesc()
                .stream()
                .map(this::toHistoryDto)
                .toList();
        return toAdminResponse(cfg, history);
    }

    @Transactional
    public AdminThemeResponse applyTheme(ThemeUpdateRequest req, UserEntity admin) {
        if (req == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Theme update request is required.");
        }
        PortalTheme nextTheme = PortalTheme.fromString(req.theme());
        ThemeConfigEntity cfg = getOrCreateSingletonLocked();
        PortalTheme prevTheme = cfg.getCurrentTheme();

        boolean animations = req.animationsEnabled() != null
                ? req.animationsEnabled()
                : Boolean.TRUE.equals(cfg.getAnimationsEnabled());
        boolean banner = req.festiveBannerEnabled() != null
                ? req.festiveBannerEnabled()
                : Boolean.TRUE.equals(cfg.getFestiveBannerEnabled());

        cfg.setCurrentTheme(nextTheme);
        cfg.setAnimationsEnabled(animations);
        cfg.setFestiveBannerEnabled(banner);
        // Manual theme application takes precedence and clears any superseded schedule
        cfg.setScheduledTheme(null);
        cfg.setScheduledActivateAt(null);
        cfg.setUpdatedBy(admin.getId());
        cfg.setUpdatedByName(admin.getName());
        cfg.setUpdatedAt(LocalDateTime.now());
        ThemeConfigEntity saved = themeRepository.saveAndFlush(cfg);

        String note = (req.note() != null && !req.note().isBlank())
                ? req.note().trim()
                : "Global theme updated by System Administrator";
        recordHistoryAndAudit(prevTheme, saved, admin.getId(), admin.getName(), admin.getEmail(), note);

        broadcastAfterCommit(saved);
        return getAdminThemeConfig();
    }

    @Transactional
    public AdminThemeResponse updateSettings(ThemeSettingsUpdateRequest req, UserEntity admin) {
        if (req == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Theme settings payload is required.");
        }
        ThemeConfigEntity cfg = getOrCreateSingletonLocked();
        PortalTheme prevTheme = cfg.getCurrentTheme();

        if (req.animationsEnabled() != null) {
            cfg.setAnimationsEnabled(req.animationsEnabled());
        }
        if (req.festiveBannerEnabled() != null) {
            cfg.setFestiveBannerEnabled(req.festiveBannerEnabled());
        }
        if (req.autoSeasonalEnabled() != null) {
            cfg.setAutoSeasonalEnabled(req.autoSeasonalEnabled());
        }

        if (req.scheduledTheme() != null || req.scheduledActivateAt() != null) {
            if (req.scheduledTheme() == null || req.scheduledTheme().isBlank()
                    || req.scheduledActivateAt() == null || req.scheduledActivateAt().isBlank()) {
                cfg.setScheduledTheme(null);
                cfg.setScheduledActivateAt(null);
            } else {
                PortalTheme scheduled = PortalTheme.fromString(req.scheduledTheme());
                LocalDateTime activateAt;
                try {
                    activateAt = LocalDateTime.parse(req.scheduledActivateAt().trim());
                } catch (DateTimeParseException ex) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Invalid schedule timestamp. Use ISO local datetime (YYYY-MM-DDTHH:mm)."
                    );
                }
                if (activateAt.isBefore(LocalDateTime.now().minusMinutes(1))) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Scheduled activation time must be in the future."
                    );
                }
                cfg.setScheduledTheme(scheduled);
                cfg.setScheduledActivateAt(activateAt);
            }
        }

        cfg.setUpdatedBy(admin.getId());
        cfg.setUpdatedByName(admin.getName());
        cfg.setUpdatedAt(LocalDateTime.now());
        ThemeConfigEntity saved = themeRepository.saveAndFlush(cfg);

        mapper.appendAudit(
                admin.getName(),
                admin.getRole().name(),
                "Updated Global Theme Settings",
                saved.getCurrentTheme().name(),
                "SYSTEM",
                "INFO",
                String.format("Animations=%s, FestiveBanner=%s, Scheduled=%s",
                        saved.getAnimationsEnabled(),
                        saved.getFestiveBannerEnabled(),
                        saved.getScheduledTheme() != null
                                ? saved.getScheduledTheme().name() + "@" + saved.getScheduledActivateAt()
                                : "None")
        );

        // Log option change in history if visibility toggles changed
        historyRepository.save(ThemeChangeHistoryEntity.builder()
                .previousTheme(prevTheme)
                .newTheme(saved.getCurrentTheme())
                .animationsEnabled(Boolean.TRUE.equals(saved.getAnimationsEnabled()))
                .festiveBannerEnabled(Boolean.TRUE.equals(saved.getFestiveBannerEnabled()))
                .changedBy(admin.getId())
                .changedByName(admin.getName())
                .changedByEmail(admin.getEmail())
                .note("Updated theme display / schedule options")
                .changedAt(LocalDateTime.now())
                .build());

        broadcastAfterCommit(saved);
        return getAdminThemeConfig();
    }

    @Transactional
    public AdminThemeResponse resetToDefault(UserEntity admin) {
        ThemeConfigEntity cfg = getOrCreateSingletonLocked();
        PortalTheme prevTheme = cfg.getCurrentTheme();

        cfg.setCurrentTheme(PortalTheme.DEFAULT);
        cfg.setAnimationsEnabled(true);
        cfg.setFestiveBannerEnabled(true);
        cfg.setScheduledTheme(null);
        cfg.setScheduledActivateAt(null);
        cfg.setAutoSeasonalEnabled(false);
        cfg.setUpdatedBy(admin.getId());
        cfg.setUpdatedByName(admin.getName());
        cfg.setUpdatedAt(LocalDateTime.now());
        ThemeConfigEntity saved = themeRepository.saveAndFlush(cfg);

        recordHistoryAndAudit(
                prevTheme,
                saved,
                admin.getId(),
                admin.getName(),
                admin.getEmail(),
                "Emergency reset to Default Theme"
        );

        broadcastAfterCommit(saved);
        return getAdminThemeConfig();
    }

    /**
     * Checks every 30 seconds whether an administrator-scheduled theme activation is due.
     */
    @Scheduled(fixedDelay = 30_000)
    @Transactional
    public void processScheduledThemeActivation() {
        ThemeConfigEntity cfg = themeRepository.findSingletonForUpdate().orElse(null);
        if (cfg == null || cfg.getScheduledTheme() == null || cfg.getScheduledActivateAt() == null) {
            return;
        }
        LocalDateTime now = LocalDateTime.now();
        if (now.isBefore(cfg.getScheduledActivateAt())) {
            return;
        }

        PortalTheme prevTheme = cfg.getCurrentTheme();
        PortalTheme nextTheme = cfg.getScheduledTheme();

        cfg.setCurrentTheme(nextTheme);
        cfg.setScheduledTheme(null);
        cfg.setScheduledActivateAt(null);
        cfg.setUpdatedAt(now);
        ThemeConfigEntity saved = themeRepository.saveAndFlush(cfg);

        historyRepository.save(ThemeChangeHistoryEntity.builder()
                .previousTheme(prevTheme)
                .newTheme(nextTheme)
                .animationsEnabled(Boolean.TRUE.equals(saved.getAnimationsEnabled()))
                .festiveBannerEnabled(Boolean.TRUE.equals(saved.getFestiveBannerEnabled()))
                .changedBy(saved.getUpdatedBy())
                .changedByName(saved.getUpdatedByName())
                .changedByEmail("scheduler@edl.lk")
                .note("Activated via scheduled global theme rule")
                .changedAt(now)
                .build());

        mapper.appendAudit(
                "Theme Scheduler",
                "SYSTEM",
                "Activated Scheduled Global Theme",
                nextTheme.name(),
                "SYSTEM",
                "INFO",
                "Automatically transitioned global theme from " + prevTheme.name() + " to " + nextTheme.name() + "."
        );

        log.info("Scheduled theme activated: {} -> {}", prevTheme, nextTheme);
        broadcastAfterCommit(saved);
    }

    private ThemeConfigEntity getOrCreateSingletonReadWrite() {
        return themeRepository.findById(1L).orElseGet(this::createDefaultSingleton);
    }

    private ThemeConfigEntity getOrCreateSingletonLocked() {
        return themeRepository.findSingletonForUpdate().orElseGet(this::createDefaultSingleton);
    }

    private ThemeConfigEntity createDefaultSingleton() {
        LocalDateTime now = LocalDateTime.now();
        return themeRepository.saveAndFlush(ThemeConfigEntity.builder()
                .id(1L)
                .currentTheme(PortalTheme.DEFAULT)
                .animationsEnabled(true)
                .festiveBannerEnabled(true)
                .autoSeasonalEnabled(false)
                .updatedByName("System")
                .createdAt(now)
                .updatedAt(now)
                .build());
    }

    private void recordHistoryAndAudit(
            PortalTheme prevTheme,
            ThemeConfigEntity saved,
            Long actorId,
            String actorName,
            String actorEmail,
            String note
    ) {
        historyRepository.save(ThemeChangeHistoryEntity.builder()
                .previousTheme(prevTheme)
                .newTheme(saved.getCurrentTheme())
                .animationsEnabled(Boolean.TRUE.equals(saved.getAnimationsEnabled()))
                .festiveBannerEnabled(Boolean.TRUE.equals(saved.getFestiveBannerEnabled()))
                .changedBy(actorId)
                .changedByName(actorName)
                .changedByEmail(actorEmail)
                .note(note)
                .changedAt(LocalDateTime.now())
                .build());

        mapper.appendAudit(
                actorName,
                "ADMIN",
                "Applied Global Theme",
                saved.getCurrentTheme().name(),
                "SYSTEM",
                "INFO",
                "Changed global portal theme from " + prevTheme.name() + " to " + saved.getCurrentTheme().name() + ". " + note
        );
    }

    private void broadcastAfterCommit(ThemeConfigEntity saved) {
        ThemeResponse publicPayload = toPublicResponse(saved);
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    themeEventService.broadcast(publicPayload);
                    eventBroadcaster.publishThemeEvent();
                }
            });
        } else {
            themeEventService.broadcast(publicPayload);
            eventBroadcaster.publishThemeEvent();
        }
    }

    private ThemeResponse toPublicResponse(ThemeConfigEntity cfg) {
        return new ThemeResponse(
                cfg.getCurrentTheme().name(),
                Boolean.TRUE.equals(cfg.getAnimationsEnabled()),
                Boolean.TRUE.equals(cfg.getFestiveBannerEnabled()),
                cfg.getUpdatedAt() != null ? cfg.getUpdatedAt().toString() : ""
        );
    }

    private AdminThemeResponse toAdminResponse(ThemeConfigEntity cfg, List<ThemeHistoryDto> history) {
        return new AdminThemeResponse(
                cfg.getCurrentTheme().name(),
                Boolean.TRUE.equals(cfg.getAnimationsEnabled()),
                Boolean.TRUE.equals(cfg.getFestiveBannerEnabled()),
                cfg.getScheduledTheme() != null ? cfg.getScheduledTheme().name() : null,
                cfg.getScheduledActivateAt() != null ? cfg.getScheduledActivateAt().toString() : null,
                Boolean.TRUE.equals(cfg.getAutoSeasonalEnabled()),
                cfg.getUpdatedByName(),
                cfg.getUpdatedAt() != null ? cfg.getUpdatedAt().format(DISPLAY_DT) : "",
                history
        );
    }

    private ThemeHistoryDto toHistoryDto(ThemeChangeHistoryEntity h) {
        return new ThemeHistoryDto(
                String.valueOf(h.getId()),
                h.getPreviousTheme().name(),
                h.getNewTheme().name(),
                Boolean.TRUE.equals(h.getAnimationsEnabled()),
                Boolean.TRUE.equals(h.getFestiveBannerEnabled()),
                h.getChangedByName(),
                h.getChangedByEmail(),
                h.getNote() != null ? h.getNote() : "",
                h.getChangedAt() != null ? h.getChangedAt().format(DISPLAY_DT) : ""
        );
    }
}
