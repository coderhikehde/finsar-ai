package com.finsar.infrastructure.security;

import com.finsar.domain.security.AppUser;
import com.finsar.domain.security.Role;
import com.finsar.infrastructure.config.SecurityProperties;
import com.finsar.infrastructure.persistence.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Component
public class DemoUserInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoUserInitializer.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final SecurityProperties properties;

    public DemoUserInitializer(UserRepository userRepository,
                               PasswordEncoder passwordEncoder,
                               SecurityProperties properties) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.properties = properties;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (properties.demoPassword() == null || properties.demoPassword().isBlank()) {
            log.warn("DEMO_PASSWORD is not set; skipping demo RBAC users");
            return;
        }
        List<DemoUser> demos = List.of(
                new DemoUser("analyst", "Aarav Analyst", Role.ANALYST),
                new DemoUser("senior", "Meera Senior Analyst", Role.SENIOR_ANALYST),
                new DemoUser("compliance", "Rohan Compliance Officer", Role.COMPLIANCE_OFFICER),
                new DemoUser("admin", "Nisha Administrator", Role.ADMIN)
        );
        for (DemoUser demo : demos) {
            if (!userRepository.existsByUsername(demo.username())) {
                userRepository.save(new AppUser(
                        demo.username(),
                        passwordEncoder.encode(properties.demoPassword()),
                        demo.displayName(),
                        demo.role()
                ));
            }
        }
        log.info("Demo RBAC users ready: analyst, senior, compliance, admin");
    }

    private record DemoUser(String username, String displayName, Role role) {
    }
}
