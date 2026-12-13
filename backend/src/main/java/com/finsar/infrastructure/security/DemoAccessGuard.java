package com.finsar.infrastructure.security;

import com.finsar.domain.security.AppUser;
import com.finsar.infrastructure.persistence.UserRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

/**
 * Second line of defence behind {@link DemoReadOnlyFilter} for service-level
 * calls that could mutate users or credentials.
 */
@Component
public class DemoAccessGuard {

    private final UserRepository userRepository;

    public DemoAccessGuard(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public void requireWritable(String operation) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            return;
        }
        AppUser user = userRepository.findByUsername(authentication.getName()).orElse(null);
        if (user != null && user.isReadOnly()) {
            throw new AccessDeniedException(
                    "Demo users are read-only and cannot " + operation + ".");
        }
    }
}
