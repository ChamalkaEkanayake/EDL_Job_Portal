package lk.ceb.jobportal.controller;

import jakarta.validation.Valid;
import lk.ceb.jobportal.dto.AiDtos.AiChatRequest;
import lk.ceb.jobportal.dto.AiDtos.AiChatResponse;
import lk.ceb.jobportal.dto.AiDtos.AiStatusResponse;
import lk.ceb.jobportal.service.ApplicantAiService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

/**
 * REST endpoints for the Applicant-only AI Assistant chat widget.
 * All routes require a valid JWT via Spring Security.
 */
@RestController
@RequestMapping("/api/ai/applicant")
@RequiredArgsConstructor
public class AiAssistantController {

    private final ApplicantAiService applicantAiService;

    /** Returns whether Gemini AI is configured and which model is active. */
    @GetMapping("/status")
    public ResponseEntity<AiStatusResponse> status(Authentication authentication) {
        return ResponseEntity.ok(applicantAiService.getStatus(authentication.getName()));
    }

    /** Generates a context-aware AI reply for the signed-in applicant. */
    @PostMapping("/chat")
    public ResponseEntity<AiChatResponse> chat(
            @Valid @RequestBody AiChatRequest request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(applicantAiService.chat(request, authentication.getName()));
    }
}
