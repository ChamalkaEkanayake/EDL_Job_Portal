package lk.ceb.jobportal.dto;

import java.util.List;

public final class ThemeDtos {

    private ThemeDtos() {
    }

    /**
     * Publicly safe active global theme configuration.
     */
    public record ThemeResponse(
            String currentTheme,
            boolean animationsEnabled,
            boolean festiveBannerEnabled,
            String updatedAt
    ) {
    }

    /**
     * Full administrative theme management configuration and change history.
     */
    public record AdminThemeResponse(
            String currentTheme,
            boolean animationsEnabled,
            boolean festiveBannerEnabled,
            String scheduledTheme,
            String scheduledActivateAt,
            boolean autoSeasonalEnabled,
            String updatedByName,
            String updatedAt,
            List<ThemeHistoryDto> history
    ) {
    }

    public record ThemeUpdateRequest(
            String theme,
            Boolean animationsEnabled,
            Boolean festiveBannerEnabled,
            String note
    ) {
    }

    public record ThemeSettingsUpdateRequest(
            Boolean animationsEnabled,
            Boolean festiveBannerEnabled,
            Boolean autoSeasonalEnabled,
            String scheduledTheme,
            String scheduledActivateAt
    ) {
    }

    public record ThemeHistoryDto(
            String id,
            String previousTheme,
            String newTheme,
            boolean animationsEnabled,
            boolean festiveBannerEnabled,
            String changedByName,
            String changedByEmail,
            String note,
            String changedAt
    ) {
    }
}
