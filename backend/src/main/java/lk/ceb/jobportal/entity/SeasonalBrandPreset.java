package lk.ceb.jobportal.entity;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Arrays;

/**
 * Subtle seasonal logo and chatbot branding presets for the enterprise portal.
 */
public enum SeasonalBrandPreset {
    DEFAULT("EDL Standard Branding"),
    CHRISTMAS("Christmas Edition"),
    AVURUDU("Sinhala & Tamil New Year"),
    VESAK("Vesak & Poson Festival"),
    EID("Ramadan / Eid Mubarak"),
    INDEPENDENCE("National Independence Day"),
    NEW_YEAR("New Year Celebration"),
    MONSOON("Monsoon Season");

    private final String displayName;

    SeasonalBrandPreset(String displayName) {
        this.displayName = displayName;
    }

    public String getDisplayName() {
        return displayName;
    }

    public static SeasonalBrandPreset fromString(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Branding preset identifier is required.");
        }
        String normalized = raw.trim().toUpperCase().replace('-', '_').replace(' ', '_');
        return Arrays.stream(values())
                .filter(p -> p.name().equals(normalized))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Unsupported branding preset identifier: " + raw
                ));
    }
}
