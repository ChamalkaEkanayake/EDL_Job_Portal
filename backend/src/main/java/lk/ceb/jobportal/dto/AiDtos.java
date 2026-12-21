package lk.ceb.jobportal.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

/**
 * Request and response DTOs for the Applicant AI Assistant endpoints.
 */
public class AiDtos {

    /** Single prior message turn sent by the client for multi-turn conversation context. */
    public record ChatTurn(
            String role,
            String text
    ) {}

    /** Chat prompt payload submitted by an authenticated applicant. */
    public record AiChatRequest(
            @NotBlank(message = "Message is required")
            @Size(max = 2000, message = "Message must not exceed 2000 characters")
            String message,
            String language,
            List<ChatTurn> history
    ) {}

    /** Quick-navigation pill rendered beneath an AI reply. */
    public record SuggestedLink(
            String label,
            String path
    ) {}

    /** AI reply payload including configuration state and suggested portal links. */
    public record AiChatResponse(
            String reply,
            boolean configured,
            String model,
            List<SuggestedLink> suggestedLinks
    ) {}

    /** Health/configuration status of the Gemini AI integration. */
    public record AiStatusResponse(
            boolean configured,
            String model
    ) {}
}
