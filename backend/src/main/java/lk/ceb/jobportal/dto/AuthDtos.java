package lk.ceb.jobportal.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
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

    public record RegisterRequest(
            @NotBlank(message = "Full name is required")
            String fullName,

            @NotBlank(message = "Email is required")
            @Email(message = "Invalid email format")
            String email,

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
}
