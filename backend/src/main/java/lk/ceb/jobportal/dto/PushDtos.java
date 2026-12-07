package lk.ceb.jobportal.dto;

import jakarta.validation.constraints.NotBlank;

public final class PushDtos {

    private PushDtos() {
    }

    public record RegisterTokenRequest(
            @NotBlank(message = "userEmail is required") String userEmail,
            String userRole,
            @NotBlank(message = "token is required") String token,
            String deviceLabel
    ) {
    }

    public record UnregisterTokenRequest(
            @NotBlank(message = "token is required") String token
    ) {
    }

    public record SendPushRequest(
            String targetEmail,
            String targetRole,
            @NotBlank(message = "title is required") String title,
            @NotBlank(message = "body is required") String body,
            String actionPath
    ) {
    }

    public record PushStatusResponse(
            boolean firebaseInitialized,
            long registeredTokens
    ) {
    }

    public record SendPushResponse(
            int attempted,
            int delivered,
            int prunedInvalidTokens,
            String message
    ) {
    }
}
