package com.finsar.api.dto;

import com.finsar.domain.security.Role;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class UserAdminDtos {

    private UserAdminDtos() {
    }

    public record UserDto(
            Long id,
            String username,
            String displayName,
            String role,
            boolean enabled,
            boolean readOnly
    ) {
    }

    public record CreateUserRequest(
            @NotBlank @Size(max = 64) String username,
            @NotBlank @Size(min = 12, max = 120) String password,
            @NotBlank @Size(max = 120) String displayName,
            @NotNull Role role
    ) {
    }

    public record UpdateUserStatusRequest(@NotNull Boolean enabled) {
    }
}
