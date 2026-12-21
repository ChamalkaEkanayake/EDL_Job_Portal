package lk.ceb.jobportal.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lk.ceb.jobportal.entity.UserRole;

public class AuthDtos {

    public record LoginRequest(
            @NotBlank(message = "Email is required")
            @Email(message = "Invalid email format")
            String email,

            @NotBlank(message = "Password is required")
            String password
    ) {}

    public record SendRegistrationOtpRequest(
            @NotBlank(message = "Email is required")
            @Email(message = "Please enter a valid email address")
            String email
    ) {}

    public record SendRegistrationOtpResponse(
            String email,
            int expiresInSeconds,
            int resendCooldownSeconds,
            String message
    ) {}

    public record VerifyRegistrationOtpRequest(
            @NotBlank(message = "Email is required")
            @Email(message = "Invalid email format")
            String email,

            @NotBlank(message = "6-digit verification code is required")
            @Pattern(regexp = "\\d{6}", message = "Please enter a valid 6-digit verification code")
            String otp
    ) {}

    public record VerifyRegistrationOtpResponse(
            boolean verified,
            String verificationToken,
            String message
    ) {}

    public record RegisterRequest(
            @NotBlank(message = "Full name is required")
            String fullName,

            @NotBlank(message = "Email is required")
            @Email(message = "Invalid email format")
            String email,

            @NotBlank(message = "Please verify your email address before registering")
            String verificationToken,

            @NotBlank(message = "NIC is required")
            String nic,

            @NotBlank(message = "Phone number is required")
            String phone,

            @NotBlank(message = "Password is required")
            @Size(min = 6, message = "Password must be at least 6 characters")
            String password
    ) {}

    public record UserSummaryDto(
            String id,
            String name,
            String email,
            UserRole role,
            String department,
            String avatar
    ) {}

    public record AuthResponse(
            String token,
            UserSummaryDto user
    ) {}

    public record SendPasswordResetOtpRequest(
            @NotBlank(message = "Email is required")
            @Email(message = "Please enter a valid email address")
            String email
    ) {}

    public record SendPasswordResetOtpResponse(
            String email,
            int expiresInSeconds,
            int resendCooldownSeconds,
            String message
    ) {}

    public record VerifyPasswordResetOtpRequest(
            @NotBlank(message = "Email is required")
            @Email(message = "Invalid email format")
            String email,

            @NotBlank(message = "6-digit security code is required")
            @Pattern(regexp = "\\d{6}", message = "Please enter a valid 6-digit security code")
            String otp
    ) {}

    public record VerifyPasswordResetOtpResponse(
            boolean verified,
            String resetToken,
            String message
    ) {}

    public record ResetPasswordRequest(
            @NotBlank(message = "Email is required")
            @Email(message = "Invalid email format")
            String email,

            @NotBlank(message = "Reset session token is required")
            String resetToken,

            @NotBlank(message = "New password is required")
            @Size(min = 6, message = "Password must be at least 6 characters")
            String newPassword
    ) {}
}
