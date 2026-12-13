package com.finsar.infrastructure.audit;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.finsar.application.audit.AuditService;
import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletResponse;
import jakarta.servlet.http.HttpServletRequest;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.validation.BindingResult;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.security.Principal;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

@Aspect
@Component
@Order(Ordered.LOWEST_PRECEDENCE)
public class AuditAspect {

    private static final Logger log = LoggerFactory.getLogger(AuditAspect.class);
    private static final int MAX_JSON = 8000;
    private static final List<Pattern> SENSITIVE_PATTERNS = List.of(
            Pattern.compile("(\"password\"\\s*:\\s*)\"[^\"]*\""),
            Pattern.compile("(\"passwordHash\"\\s*:\\s*)\"[^\"]*\""),
            Pattern.compile("(\"accessToken\"\\s*:\\s*)\"[^\"]*\""),
            Pattern.compile("(\"refreshToken\"\\s*:\\s*)\"[^\"]*\"")
    );

    private final AuditService auditService;
    private final ObjectMapper objectMapper;

    public AuditAspect(AuditService auditService, ObjectMapper objectMapper) {
        this.auditService = auditService;
        this.objectMapper = objectMapper;
    }

    @Around("within(@org.springframework.web.bind.annotation.RestController *) && ("
            + "@annotation(org.springframework.web.bind.annotation.PostMapping) || "
            + "@annotation(org.springframework.web.bind.annotation.PatchMapping) || "
            + "@annotation(org.springframework.web.bind.annotation.PutMapping) || "
            + "@annotation(org.springframework.web.bind.annotation.DeleteMapping))")
    public Object audit(ProceedingJoinPoint joinPoint) throws Throwable {
        ServletRequestAttributes attributes =
                (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
        if (attributes == null) {
            return joinPoint.proceed();
        }
        HttpServletRequest request = attributes.getRequest();
        if (request.getRequestURI().startsWith("/api/auth")) {
            return joinPoint.proceed();
        }

        String actor = actor();
        String action = request.getMethod() + " " + request.getRequestURI();
        String entityType = joinPoint.getSignature().getDeclaringType().getSimpleName();
        String entityId = request.getRequestURI();
        String beforeJson = sanitize(toJson(joinPoint.getArgs()));

        try {
            Object result = joinPoint.proceed();
            persist(actor, action, entityType, entityId, beforeJson, sanitize(toJson(result)), request);
            return result;
        } catch (Throwable throwable) {
            persist(actor, action, entityType, entityId, beforeJson,
                    sanitize("{\"error\":\"" + throwable.getClass().getSimpleName() + "\"}"), request);
            throw throwable;
        }
    }

    private void persist(String actor, String action, String entityType, String entityId,
                         String beforeJson, String afterJson, HttpServletRequest request) {
        try {
            auditService.record(actor, action, entityType, entityId,
                    truncate(beforeJson), truncate(afterJson), request.getRemoteAddr());
        } catch (RuntimeException exception) {
            log.error("Failed to append audit entry for {}", action, exception);
        }
    }

    private String actor() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication == null ? "anonymous" : authentication.getName();
    }

    private String toJson(Object value) {
        try {
            return objectMapper.writeValueAsString(safeArguments(value));
        } catch (Exception exception) {
            return String.valueOf(value);
        }
    }

    private Object safeArguments(Object value) {
        if (value instanceof Object[] array) {
            List<Object> safe = new ArrayList<>();
            for (Object item : array) {
                if (item instanceof ServletRequest || item instanceof ServletResponse
                        || item instanceof BindingResult || item instanceof Authentication
                        || item instanceof Principal) {
                    continue;
                }
                safe.add(item);
            }
            return safe;
        }
        return value;
    }

    private String sanitize(String json) {
        if (json == null) {
            return null;
        }
        String sanitized = json;
        for (Pattern pattern : SENSITIVE_PATTERNS) {
            sanitized = pattern.matcher(sanitized).replaceAll("$1\"[REDACTED]\"");
        }
        return sanitized;
    }

    private String truncate(String value) {
        if (value == null) {
            return null;
        }
        return value.length() <= MAX_JSON ? value : value.substring(0, MAX_JSON - 1) + "…";
    }
}
