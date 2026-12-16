package lk.ceb.jobportal.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

public class AiDtos {

    public record ChatTurn(
            String role,
            String text
    ) {}

    public record AiChatRequest(
            @NotBlank(message = "Message is required")
            @Size(max = 2000, message = "Message must not exceed 2000 characters")
            String message,
            String language,
            List<ChatTurn> history
    ) {}

    public record SuggestedLink(
            String label,
            String path
    ) {}

    public record AiChatResponse(
            String reply,
            boolean configured,
            String model,
            List<SuggestedLink> suggestedLinks
    ) {}

    public record AiStatusResponse(
            boolean configured,
            String model
    ) {}
}
