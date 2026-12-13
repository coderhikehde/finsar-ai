package com.finsar.api;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestPropertySource(properties = {
        "finsar.security.jwt-secret=test-only-jwt-secret-that-is-long-enough-123456",
        "finsar.security.demo-password=test-password"
})
class DemoModeApiTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void healthReportsDatabase() throws Exception {
        mockMvc.perform(get("/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.database").value("UP"))
                .andExpect(jsonPath("$.vectorStore").value("NOT_APPLICABLE"));
    }

    @Test
    void demoAdminIsReadOnlyForUserManagement() throws Exception {
        String admin = login("admin");

        mockMvc.perform(get("/api/v1/admin/users")
                        .header("Authorization", "Bearer " + admin))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/admin/users")
                        .header("Authorization", "Bearer " + admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"username":"intruder","password":"a-long-password-123","displayName":"Intruder","role":"ANALYST"}
                                """))
                .andExpect(status().isForbidden());
    }

    @Test
    void demoAdminCannotImportTransactions() throws Exception {
        String admin = login("admin");
        mockMvc.perform(post("/api/v1/transactions")
                        .header("Authorization", "Bearer " + admin)
                        .header("Idempotency-Key", "demo-readonly-import")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"fromAccount":"10294","toAccount":"88310","amount":1000.00,"channel":"UPI"}
                                """))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminCanResetDemoScenarios() throws Exception {
        String admin = login("admin");
        mockMvc.perform(post("/api/v1/admin/demo/reset")
                        .header("Authorization", "Bearer " + admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("RESET"))
                .andExpect(jsonPath("$.scenarios.length()").value(3))
                .andExpect(jsonPath("$.scenarios[0].accountNumber").value("10294"))
                .andExpect(jsonPath("$.scenarios[1].accountNumber").value("88310"))
                .andExpect(jsonPath("$.scenarios[2].accountNumber").value("44912"));

        // The reset also runs detection so the Alerts queue is usable in the demo.
        mockMvc.perform(get("/api/v1/alerts")
                        .header("Authorization", "Bearer " + admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(org.hamcrest.Matchers.greaterThan(0)));
    }

    @Test
    void analystCannotResetDemoScenarios() throws Exception {
        String analyst = login("analyst");
        mockMvc.perform(post("/api/v1/admin/demo/reset")
                        .header("Authorization", "Bearer " + analyst))
                .andExpect(status().isForbidden());
    }

    @Test
    void loginReturnsReadOnlyFlag() throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"compliance\",\"password\":\"test-password\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.readOnly").value(true))
                .andReturn();
        JsonNode body = objectMapper.readTree(result.getResponse().getContentAsString());
        org.junit.jupiter.api.Assertions.assertEquals("COMPLIANCE_OFFICER", body.path("user").path("role").asText());
    }

    private String login(String username) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + username + "\",\"password\":\"test-password\"}"))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).path("accessToken").asText();
    }
}
