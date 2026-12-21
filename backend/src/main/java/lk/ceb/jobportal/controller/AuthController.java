package lk.ceb.jobportal.controller;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lk.ceb.jobportal.dto.AuthDtos.*;
import lk.ceb.jobportal.service.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(authService.login(request, servletRequest.getRemoteAddr()));
    }

    @PostMapping("/send-registration-otp")
    public ResponseEntity<SendRegistrationOtpResponse> sendRegistrationOtp(
            @Valid @RequestBody SendRegistrationOtpRequest request
    ) {
        return ResponseEntity.ok(authService.sendRegistrationOtp(request));
    }

    @PostMapping("/verify-registration-otp")
    public ResponseEntity<VerifyRegistrationOtpResponse> verifyRegistrationOtp(
            @Valid @RequestBody VerifyRegistrationOtpRequest request
    ) {
        return ResponseEntity.ok(authService.verifyRegistrationOtp(request));
    }

    @PostMapping("/forgot-password/send-otp")
    public ResponseEntity<SendPasswordResetOtpResponse> sendPasswordResetOtp(
            @Valid @RequestBody SendPasswordResetOtpRequest request
    ) {
        return ResponseEntity.ok(authService.sendPasswordResetOtp(request));
    }

    @PostMapping("/forgot-password/verify-otp")
    public ResponseEntity<VerifyPasswordResetOtpResponse> verifyPasswordResetOtp(
            @Valid @RequestBody VerifyPasswordResetOtpRequest request
    ) {
        return ResponseEntity.ok(authService.verifyPasswordResetOtp(request));
    }

    @PostMapping("/forgot-password/reset")
    public ResponseEntity<Map<String, String>> resetPassword(
            @Valid @RequestBody ResetPasswordRequest request,
            HttpServletRequest servletRequest
    ) {
        authService.resetPassword(request, servletRequest.getRemoteAddr());
        return ResponseEntity.ok(Map.of(
                "message",
                "Your password has been updated successfully. You can now sign in with your new password."
        ));
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(
            @Valid @RequestBody RegisterRequest request,
            HttpServletRequest servletRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(authService.register(request, servletRequest.getRemoteAddr()));
    }

    @GetMapping("/me")
    public ResponseEntity<UserSummaryDto> me(Authentication authentication) {
        return ResponseEntity.ok(authService.getCurrentUserSummary(authentication.getName()));
    }
}
