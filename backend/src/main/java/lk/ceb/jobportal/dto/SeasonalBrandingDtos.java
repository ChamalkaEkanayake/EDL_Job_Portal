package lk.ceb.jobportal.dto;

public final class SeasonalBrandingDtos {

    private SeasonalBrandingDtos() {
    }

    public record SeasonalBrandingResponse(
            String activePreset,
            boolean logoOrnamentEnabled,
            boolean chatbotOrnamentEnabled,
            boolean greetingPillEnabled,
            String customGreeting,
            String updatedAt
    ) {
    }

    public record AdminSeasonalBrandingResponse(
            String activePreset,
            boolean logoOrnamentEnabled,
            boolean chatbotOrnamentEnabled,
            boolean greetingPillEnabled,
            String customGreeting,
            String updatedByName,
            String updatedAt
    ) {
    }

    public record SeasonalBrandingUpdateRequest(
            String activePreset,
            Boolean logoOrnamentEnabled,
            Boolean chatbotOrnamentEnabled,
            Boolean greetingPillEnabled,
            String customGreeting
    ) {
    }
}
