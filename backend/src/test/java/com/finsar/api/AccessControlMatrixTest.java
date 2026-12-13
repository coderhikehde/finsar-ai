package com.finsar.api;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.finsar.api.dto.AmlDtos.RegulatoryClauseDto;
import com.finsar.domain.security.AppUser;
import com.finsar.domain.security.Role;
import com.finsar.infrastructure.persistence.UserRepository;
import com.finsar.infrastructure.rag.RegulatoryKnowledgeBase;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

/**
 * Probes every HTTP endpoint as anonymous and as each role. "allowed" means the
 * request must not be rejected with 401/403; business-level 400/404/409 is fine.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestPropertySource(properties = {
        "finsar.security.jwt-secret=test-only-jwt-secret-that-is-long-enough-123456",
        "finsar.security.demo-password=test-password"
})
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class AccessControlMatrixTest {

    private static final String REAL_ADMIN = "REAL_ADMIN";
    private static final String REAL_ADMIN_PASSWORD = "real-admin-password-123";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    /**
     * The H2 test schema has no PGVector table. Retrieval itself is covered by
     * RagEvaluationTest; here the stub isolates the HTTP authorization matrix.
     */
    @MockBean
    private RegulatoryKnowledgeBase regulatoryKnowledgeBase;

    private final Map<String, String> tokens = new LinkedHashMap<>();
    private long sarId;
    private long freezeId;

    @BeforeAll
    void setUp() throws Exception {
        when(regulatoryKnowledgeBase.search(anyString(), anyInt())).thenReturn(List.of(
                new RegulatoryClauseDto("rbi-kyc-38", "RBI Master Direction KYC", "38",
                        "Periodic KYC", "Regulated entities must monitor transactions against the customer profile.",
                        0.91)));
        if (userRepository.findByUsername("realadmin").isEmpty()) {
            userRepository.save(new AppUser(
                    "realadmin",
                    passwordEncoder.encode(REAL_ADMIN_PASSWORD),
                    "Real Administrator",
                    Role.ADMIN
            ));
        }
        tokens.put("ANALYST", login("analyst", "test-password"));
        tokens.put("SENIOR_ANALYST", login("senior", "test-password"));
        tokens.put("COMPLIANCE_OFFICER", login("compliance", "test-password"));
        tokens.put("ADMIN", login("admin", "test-password"));
        tokens.put(REAL_ADMIN, login("realadmin", REAL_ADMIN_PASSWORD));

        // Seed the three scenarios and capture live ids for the lifecycle probes.
        status("POST", "/api/v1/admin/demo/reset", null, tokens.get("ADMIN"));

        JsonNode investigation = body("POST", "/api/aml/investigate/10294", null, tokens.get("ANALYST"));
        sarId = investigation.path("sarReport").path("id").asLong();

        JsonNode freeze = body("POST", "/api/v1/freeze-requests",
                "{\"accountNumber\":\"10294\",\"reason\":\"Access control matrix probe\"}",
                tokens.get("ANALYST"));
        freezeId = freeze.path("id").asLong();
    }

    @Test
    void anonymousRequestsAreRejected() throws Exception {
        List<String> failures = new ArrayList<>();
        for (String[] endpoint : protectedEndpoints()) {
            int status = status(endpoint[0], endpoint[1], null, null);
            if (status != 401) {
                failures.add(endpoint[0] + " " + endpoint[1] + " expected 401 but was " + status);
            }
        }
        assertTrue(failures.isEmpty(), String.join("\n", failures));
    }

    @Test
    void roleMatrix() throws Exception {
        List<String> failures = new ArrayList<>();

        // Any authenticated role.
        for (String[] endpoint : anyAuthenticatedEndpoints()) {
            check(failures, endpoint[0], endpoint[1], null, allRoles());
        }
        // Admin read.
        check(failures, "GET", "/api/v1/admin/users", null, adminOnly());
        // Admin writes are blocked for read-only demo admins.
        check(failures, "POST", "/api/v1/admin/users", "{}", realAdminOnly());
        check(failures, "PATCH", "/api/v1/admin/users/999999/enabled", "{\"enabled\":true}", realAdminOnly());
        // Data import is blocked for every read-only demo user.
        check(failures, "POST", "/api/v1/transactions", "{}", realAdminOnly());
        check(failures, "POST", "/api/v1/transactions/batch", "{}", realAdminOnly());
        check(failures, "POST", "/api/v1/accounts", "{}", realAdminOnly());
        check(failures, "PUT", "/api/v1/accounts/10294", "{}", realAdminOnly());
        check(failures, "DELETE", "/api/v1/accounts/99999", null, realAdminOnly());
        // Freeze maker-checker.
        check(failures, "GET", "/api/v1/freeze-requests", null, allRoles());
        check(failures, "POST", "/api/v1/freeze-requests",
                "{\"accountNumber\":\"88310\",\"reason\":\"Matrix probe\"}", allRoles());
        check(failures, "POST", "/api/v1/freeze-requests/" + freezeId + "/approve", null,
                complianceAdmin());
        check(failures, "POST", "/api/v1/freeze-requests/" + freezeId + "/reject", null,
                complianceAdmin());
        // SAR lifecycle.
        check(failures, "GET", "/api/v1/sars/" + sarId + "/timeline", null, allRoles());
        check(failures, "GET", "/api/v1/sars/" + sarId + "/export?format=pdf", null, allRoles());
        check(failures, "POST", "/api/v1/sars/" + sarId + "/submit", null, allRoles());
        check(failures, "POST", "/api/v1/sars/" + sarId + "/escalate", null, seniorComplianceAdmin());
        check(failures, "POST", "/api/v1/sars/" + sarId + "/approve", null, complianceAdmin());
        check(failures, "POST", "/api/v1/sars/" + sarId + "/reject", null, complianceAdmin());
        check(failures, "POST", "/api/v1/sars/" + sarId + "/file", null, complianceAdmin());
        // Audit is restricted to compliance and admins.
        check(failures, "GET", "/api/v1/audit", null, complianceAdmin());
        check(failures, "GET", "/api/v1/audit/verify", null, complianceAdmin());
        // Invalid investigation id still exercises the authorization gate.
        check(failures, "GET", "/api/v1/investigations/not-a-uuid/stream", null, allRoles());
        // The demo ADMIN may reset even though it is read-only; run last because it reseeds business data.
        check(failures, "POST", "/api/v1/admin/demo/reset", null, adminOnly());

        assertTrue(failures.isEmpty(), "\n" + String.join("\n", failures));
    }

    @Test
    void unknownTokenIsRejected() throws Exception {
        int status = status("GET", "/api/aml/accounts", null, "not-a-real-token");
        assertTrue(status == 401, "Expected 401 for an invalid token but was " + status);
    }

    private void check(List<String> failures, String method, String path, String body,
                       Map<String, Boolean> expectations) throws Exception {
        for (Map.Entry<String, Boolean> expectation : expectations.entrySet()) {
            int status = status(method, path, body, tokens.get(expectation.getKey()));
            boolean denied = status == 401 || status == 403;
            if (expectation.getValue() && denied) {
                failures.add(method + " " + path + " as " + expectation.getKey()
                        + " expected access but was denied with " + status);
            }
            if (!expectation.getValue() && !denied) {
                failures.add(method + " " + path + " as " + expectation.getKey()
                        + " expected 401/403 but was allowed with " + status);
            }
        }
    }

    private Map<String, Boolean> allRoles() {
        return expectations(true, true, true, true, true);
    }

    private Map<String, Boolean> adminOnly() {
        return expectations(false, false, false, true, true);
    }

    private Map<String, Boolean> realAdminOnly() {
        return expectations(false, false, false, false, true);
    }

    private Map<String, Boolean> complianceAdmin() {
        return expectations(false, false, true, true, true);
    }

    private Map<String, Boolean> seniorComplianceAdmin() {
        return expectations(false, true, true, true, true);
    }

    private Map<String, Boolean> expectations(boolean analyst, boolean senior, boolean compliance,
                                              boolean admin, boolean realAdmin) {
        Map<String, Boolean> map = new LinkedHashMap<>();
        map.put("ANALYST", analyst);
        map.put("SENIOR_ANALYST", senior);
        map.put("COMPLIANCE_OFFICER", compliance);
        map.put("ADMIN", admin);
        map.put(REAL_ADMIN, realAdmin);
        return map;
    }

    private List<String[]> anyAuthenticatedEndpoints() {
        return List.of(
                new String[]{"GET", "/api/aml/accounts"},
                new String[]{"POST", "/api/aml/simulate/SMURFING"},
                new String[]{"POST", "/api/aml/investigate/44912"},
                new String[]{"GET", "/api/v1/alerts"},
                new String[]{"GET", "/api/v1/sars"},
                new String[]{"GET", "/api/v1/accounts/10294/transactions"},
                new String[]{"GET", "/api/v1/regulations"},
                new String[]{"GET", "/api/v1/graph/account/10294"},
                new String[]{"GET", "/api/v1/graph/path?source=10294&sink=88310"},
                new String[]{"GET", "/api/v1/accounts/10294"}
        );
    }

    private List<String[]> protectedEndpoints() {
        List<String[]> endpoints = new ArrayList<>(anyAuthenticatedEndpoints());
        endpoints.addAll(List.of(
                new String[]{"GET", "/api/v1/admin/users"},
                new String[]{"POST", "/api/v1/admin/users"},
                new String[]{"PATCH", "/api/v1/admin/users/999999/enabled"},
                new String[]{"POST", "/api/v1/admin/demo/reset"},
                new String[]{"POST", "/api/v1/transactions"},
                new String[]{"POST", "/api/v1/transactions/batch"},
                new String[]{"POST", "/api/v1/accounts"},
                new String[]{"PUT", "/api/v1/accounts/10294"},
                new String[]{"DELETE", "/api/v1/accounts/99999"},
                new String[]{"GET", "/api/v1/freeze-requests"},
                new String[]{"POST", "/api/v1/freeze-requests"},
                new String[]{"POST", "/api/v1/freeze-requests/1/approve"},
                new String[]{"POST", "/api/v1/freeze-requests/1/reject"},
                new String[]{"GET", "/api/v1/sars/1/timeline"},
                new String[]{"GET", "/api/v1/sars/1/export?format=pdf"},
                new String[]{"POST", "/api/v1/sars/1/submit"},
                new String[]{"POST", "/api/v1/sars/1/escalate"},
                new String[]{"POST", "/api/v1/sars/1/approve"},
                new String[]{"POST", "/api/v1/sars/1/reject"},
                new String[]{"POST", "/api/v1/sars/1/file"},
                new String[]{"GET", "/api/v1/audit"},
                new String[]{"GET", "/api/v1/audit/verify"},
                new String[]{"GET", "/api/v1/investigations/not-a-uuid/stream"}
        ));
        return endpoints;
    }

    private String login(String username, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + username + "\",\"password\":\"" + password + "\"}"))
                .andReturn();
        if (result.getResponse().getStatus() != 200) {
            throw new IllegalStateException("Login failed for " + username + ": "
                    + result.getResponse().getStatus());
        }
        return objectMapper.readTree(result.getResponse().getContentAsString()).path("accessToken").asText();
    }

    private int status(String method, String path, String body, String token) throws Exception {
        return mockMvc.perform(request(method, path, body, token)).andReturn().getResponse().getStatus();
    }

    private JsonNode body(String method, String path, String body, String token) throws Exception {
        MvcResult result = mockMvc.perform(request(method, path, body, token)).andReturn();
        if (result.getResponse().getStatus() >= 400) {
            throw new IllegalStateException(method + " " + path + " failed with "
                    + result.getResponse().getStatus() + ": " + result.getResponse().getContentAsString());
        }
        return objectMapper.readTree(result.getResponse().getContentAsString());
    }

    private MockHttpServletRequestBuilder request(String method, String path, String body, String token) {
        MockHttpServletRequestBuilder builder = switch (method) {
            case "GET" -> get(path);
            case "POST" -> post(path);
            case "PUT" -> put(path);
            case "PATCH" -> patch(path);
            case "DELETE" -> delete(path);
            default -> throw new IllegalArgumentException("Unsupported method " + method);
        };
        if (token != null) {
            builder.header("Authorization", "Bearer " + token);
        }
        if (body != null) {
            builder.contentType(MediaType.APPLICATION_JSON).content(body);
        }
        if (path.startsWith("/api/v1/transactions")) {
            builder.header("Idempotency-Key", UUID.randomUUID().toString());
        }
        return builder;
    }
}
