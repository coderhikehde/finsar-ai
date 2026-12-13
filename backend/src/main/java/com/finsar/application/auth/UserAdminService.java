package com.finsar.application.auth;

import com.finsar.api.dto.UserAdminDtos.CreateUserRequest;
import com.finsar.api.dto.UserAdminDtos.UserDto;
import com.finsar.domain.security.AppUser;
import com.finsar.infrastructure.persistence.UserRepository;
import com.finsar.infrastructure.security.DemoAccessGuard;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class UserAdminService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final DemoAccessGuard demoAccessGuard;

    public UserAdminService(UserRepository userRepository,
                            PasswordEncoder passwordEncoder,
                            DemoAccessGuard demoAccessGuard) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.demoAccessGuard = demoAccessGuard;
    }

    @Transactional(readOnly = true)
    public List<UserDto> listUsers() {
        return userRepository.findAll().stream().map(this::toDto).toList();
    }

    @Transactional
    public UserDto createUser(CreateUserRequest request) {
        demoAccessGuard.requireWritable("create users or set passwords");
        if (userRepository.existsByUsername(request.username())) {
            throw new IllegalArgumentException("Username already exists: " + request.username());
        }
        AppUser user = new AppUser(
                request.username(),
                passwordEncoder.encode(request.password()),
                request.displayName(),
                request.role()
        );
        return toDto(userRepository.save(user));
    }

    @Transactional
    public UserDto setEnabled(Long userId, boolean enabled) {
        demoAccessGuard.requireWritable("change user access");
        AppUser user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + userId));
        user.setEnabled(enabled);
        return toDto(userRepository.save(user));
    }

    private UserDto toDto(AppUser user) {
        return new UserDto(
                user.getId(),
                user.getUsername(),
                user.getDisplayName(),
                user.getRole().name(),
                user.isEnabled(),
                user.isReadOnly()
        );
    }
}
