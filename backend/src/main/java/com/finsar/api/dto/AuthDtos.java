package com.finsar.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class AuthDtos {

    private AuthDtos() {
    }

    public record LoginRequest(
            @NotBlank @Size(max = 64) String username,
            @NotBlank @Size(max = 120) String password
    ) {
    }

    public record AuthUserDto(
            Long id,
            String username,
            String displayName,
            String role,
            boolean readOnly
    ) {
    }

    public record AuthResponse(
            String accessToken,
            String tokenType,
            long expiresIn,
            AuthUserDto user
    ) {
    }
}
