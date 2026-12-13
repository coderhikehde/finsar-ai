package com.finsar.infrastructure.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/**
 * Demo-environment switches. When demo mode is enabled the public demo
 * safeguards (banner, read-only demo users, scenario reset endpoint) are active.
 */
@ConfigurationProperties(prefix = "finsar.demo")
public record DemoProperties(
        @DefaultValue("false") boolean enabled,
        @DefaultValue("true") boolean readOnlyUsers
) {
}
