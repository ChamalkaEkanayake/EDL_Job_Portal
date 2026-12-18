package lk.ceb.jobportal.entity;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Arrays;

/**
 * Supported enterprise portal themes.
 */
public enum PortalTheme {
    DEFAULT("Default Theme"),
    DARK("Dark Mode"),
    CHRISTMAS("Christmas Theme"),
    AVURUDU("Sinhala & Tamil New Year Theme"),
    EID("Ramadan / Eid Theme"),
    VALENTINE("Valentine's Day Theme"),
    HALLOWEEN("Halloween Theme"),
    NEW_YEAR("New Year Theme"),
    SUMMER("Summer Theme"),
    MONSOON("Monsoon Theme");

    private final String displayName;

    PortalTheme(String displayName) {
        this.displayName = displayName;
    }

    public String getDisplayName() {
        return displayName;
    }

    public static PortalTheme fromString(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Theme identifier is required.");
        }
        String normalized = raw.trim().toUpperCase().replace('-', '_').replace(' ', '_');
        return Arrays.stream(values())
                .filter(t -> t.name().equals(normalized))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Unsupported theme identifier: " + raw
                ));
    }
}
