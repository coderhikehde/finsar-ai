package com.finsar.infrastructure.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.finsar.infrastructure.config.RateLimitProperties;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class RateLimitFilterTest {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    void loginIsLimitedPerIpWithRetryAfter() throws Exception {
        RateLimitFilter filter = new RateLimitFilter(
                new RateLimitProperties(true, 2, 10_000, 1_000), objectMapper);
        String ip = "203.0.113.7";

        assertEquals(200, run(filter, "/api/auth/login", ip).getStatus());
        assertEquals(200, run(filter, "/api/auth/login", ip).getStatus());
        MockHttpServletResponse limited = run(filter, "/api/auth/login", ip);

        assertEquals(429, limited.getStatus());
        assertNotNull(limited.getHeader("Retry-After"));
        assertTrue(limited.getHeader("Retry-After").matches("\\d+"));
        assertTrue(limited.getContentType().contains("application/problem+json"));
        assertTrue(limited.getContentAsString().contains("\"status\":429"));
        assertTrue(limited.getContentAsString().contains("retryAfterSeconds"));

        // A different IP has its own bucket.
        assertEquals(200, run(filter, "/api/auth/login", "198.51.100.9").getStatus());
    }

    @Test
    void investigationRunsAreLimitedPerHour() throws Exception {
        RateLimitFilter filter = new RateLimitFilter(
                new RateLimitProperties(true, 100, 10_000, 1), objectMapper);
        String ip = "203.0.113.20";

        MockHttpServletRequest first = request("/api/aml/investigate/10294", ip);
        first.setMethod("POST");
        MockHttpServletResponse firstResponse = new MockHttpServletResponse();
        filter.doFilter(first, firstResponse, new MockFilterChain());
        assertEquals(200, firstResponse.getStatus());

        MockHttpServletRequest second = request("/api/aml/investigate/10294", ip);
        second.setMethod("POST");
        MockHttpServletResponse secondResponse = new MockHttpServletResponse();
        filter.doFilter(second, secondResponse, new MockFilterChain());
        assertEquals(429, secondResponse.getStatus());
    }

    private MockHttpServletResponse run(RateLimitFilter filter, String path, String ip) throws Exception {
        MockHttpServletResponse response = new MockHttpServletResponse();
        filter.doFilter(request(path, ip), response, new MockFilterChain());
        return response;
    }

    private MockHttpServletRequest request(String path, String ip) {
        MockHttpServletRequest request = new MockHttpServletRequest("POST", path);
        request.setRemoteAddr(ip);
        return request;
    }
}
