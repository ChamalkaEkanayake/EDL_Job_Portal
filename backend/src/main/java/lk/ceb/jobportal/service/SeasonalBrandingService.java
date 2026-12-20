package lk.ceb.jobportal.service;

import lk.ceb.jobportal.dto.SeasonalBrandingDtos.*;
import lk.ceb.jobportal.entity.SeasonalBrandPreset;
import lk.ceb.jobportal.entity.SeasonalBrandingConfigEntity;
import lk.ceb.jobportal.entity.UserEntity;
import lk.ceb.jobportal.repository.SeasonalBrandingRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class SeasonalBrandingService {

    private final SeasonalBrandingRepository brandingRepository;
    private final SeasonalBrandingEventService eventService;
    private final PortalMapperService mapper;

    @Transactional(readOnly = true)
    public SeasonalBrandingResponse getPublicBranding() {
        return toPublicResponse(getOrCreateSingletonReadOnly());
    }

    @Transactional(readOnly = true)
    public AdminSeasonalBrandingResponse getAdminBranding() {
        return toAdminResponse(getOrCreateSingletonReadOnly());
    }

    @Transactional
    public AdminSeasonalBrandingResponse updateBranding(SeasonalBrandingUpdateRequest req, UserEntity admin) {
        SeasonalBrandingConfigEntity cfg = getOrCreateSingleton();
        SeasonalBrandPreset nextPreset = req.activePreset() != null && !req.activePreset().isBlank()
                ? SeasonalBrandPreset.fromString(req.activePreset())
                : cfg.getActivePreset();

        cfg.setActivePreset(nextPreset);
        if (req.logoOrnamentEnabled() != null) {
            cfg.setLogoOrnamentEnabled(req.logoOrnamentEnabled());
        }
        if (req.chatbotOrnamentEnabled() != null) {
            cfg.setChatbotOrnamentEnabled(req.chatbotOrnamentEnabled());
        }
        if (req.greetingPillEnabled() != null) {
            cfg.setGreetingPillEnabled(req.greetingPillEnabled());
        }
        if (req.customGreeting() != null) {
            cfg.setCustomGreeting(sanitizeGreeting(req.customGreeting()));
        }
        cfg.setUpdatedBy(admin.getId());
        cfg.setUpdatedByName(admin.getName());

        SeasonalBrandingConfigEntity saved = brandingRepository.save(cfg);

        mapper.appendAudit(
                admin.getName(),
                admin.getRole().name(),
                "Updated Seasonal Branding",
                saved.getActivePreset().getDisplayName(),
                "SETTINGS",
                "INFO",
                String.format(
                        "Logo ornament: %s, Chatbot ornament: %s, Greeting badge: %s",
                        saved.getLogoOrnamentEnabled(),
                        saved.getChatbotOrnamentEnabled(),
                        saved.getGreetingPillEnabled()
                )
        );

        eventService.broadcast(toPublicResponse(saved));
        return toAdminResponse(saved);
    }

    @Transactional
    public AdminSeasonalBrandingResponse resetToDefault(UserEntity admin) {
        SeasonalBrandingConfigEntity cfg = getOrCreateSingleton();
        cfg.setActivePreset(SeasonalBrandPreset.DEFAULT);
        cfg.setLogoOrnamentEnabled(true);
        cfg.setChatbotOrnamentEnabled(true);
        cfg.setGreetingPillEnabled(true);
        cfg.setCustomGreeting(null);
        cfg.setUpdatedBy(admin.getId());
        cfg.setUpdatedByName(admin.getName());

        SeasonalBrandingConfigEntity saved = brandingRepository.save(cfg);

        mapper.appendAudit(
                admin.getName(),
                admin.getRole().name(),
                "Reset Seasonal Branding",
                SeasonalBrandPreset.DEFAULT.getDisplayName(),
                "SETTINGS",
                "INFO",
                "Restored standard EDL corporate branding."
        );

        eventService.broadcast(toPublicResponse(saved));
        return toAdminResponse(saved);
    }

    private SeasonalBrandingConfigEntity getOrCreateSingletonReadOnly() {
        return brandingRepository.findById(1L).orElseGet(this::buildDefaultEntity);
    }

    private SeasonalBrandingConfigEntity getOrCreateSingleton() {
        return brandingRepository.findById(1L)
                .orElseGet(() -> brandingRepository.save(buildDefaultEntity()));
    }

    private SeasonalBrandingConfigEntity buildDefaultEntity() {
        LocalDateTime now = LocalDateTime.now();
        return SeasonalBrandingConfigEntity.builder()
                .id(1L)
                .activePreset(SeasonalBrandPreset.DEFAULT)
                .logoOrnamentEnabled(true)
                .chatbotOrnamentEnabled(true)
                .greetingPillEnabled(true)
                .customGreeting(null)
                .updatedByName("System")
                .createdAt(now)
                .updatedAt(now)
                .build();
    }

    private static String sanitizeGreeting(String raw) {
        String cleaned = raw.replace("<", "").replace(">", "").trim();
        if (cleaned.isEmpty()) {
            return null;
        }
        return cleaned.length() > 100 ? cleaned.substring(0, 100) : cleaned;
    }

    private SeasonalBrandingResponse toPublicResponse(SeasonalBrandingConfigEntity cfg) {
        return new SeasonalBrandingResponse(
                cfg.getActivePreset().name(),
                Boolean.TRUE.equals(cfg.getLogoOrnamentEnabled()),
                Boolean.TRUE.equals(cfg.getChatbotOrnamentEnabled()),
                Boolean.TRUE.equals(cfg.getGreetingPillEnabled()),
                cfg.getCustomGreeting() != null ? cfg.getCustomGreeting() : "",
                cfg.getUpdatedAt() != null ? cfg.getUpdatedAt().toString() : ""
        );
    }

    private AdminSeasonalBrandingResponse toAdminResponse(SeasonalBrandingConfigEntity cfg) {
        return new AdminSeasonalBrandingResponse(
                cfg.getActivePreset().name(),
                Boolean.TRUE.equals(cfg.getLogoOrnamentEnabled()),
                Boolean.TRUE.equals(cfg.getChatbotOrnamentEnabled()),
                Boolean.TRUE.equals(cfg.getGreetingPillEnabled()),
                cfg.getCustomGreeting() != null ? cfg.getCustomGreeting() : "",
                cfg.getUpdatedByName(),
                cfg.getUpdatedAt() != null ? cfg.getUpdatedAt().toString() : ""
        );
    }
}
