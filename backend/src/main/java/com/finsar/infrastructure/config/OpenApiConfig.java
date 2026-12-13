package com.finsar.infrastructure.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.tags.Tag;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI finsarOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("FinSAR AI API")
                        .version("1.0.0")
                        .description("AML investigation, regulatory RAG, SAR lifecycle, network analysis and audit APIs."))
                .addSecurityItem(new SecurityRequirement().addList("bearerAuth"))
                .components(new Components().addSecuritySchemes("bearerAuth",
                        new SecurityScheme()
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")))
                .tags(List.of(
                        new Tag().name("Authentication").description("Login, refresh and logout"),
                        new Tag().name("AML Investigation").description("Accounts, simulations and investigation"),
                        new Tag().name("Transaction Ingestion").description("Validated async transaction ingestion"),
                        new Tag().name("Network Graph").description("Account graph, cycles and shortest paths"),
                        new Tag().name("SAR Lifecycle").description("Maker-checker SAR workflow"),
                        new Tag().name("SAR Export").description("FIU-IND JSON/PDF dossier export"),
                        new Tag().name("Freeze Approval").description("Second-approval account freeze workflow"),
                        new Tag().name("Audit").description("Hash-chained audit log"),
                        new Tag().name("User Administration").description("Admin user management"),
                        new Tag().name("Investigation Stream").description("SSE stream of persisted agent steps"),
                        new Tag().name("Compliance Queries").description("Paginated alerts, SARs, transactions and regulations"),
                        new Tag().name("Account Onboarding").description("Create accounts and update KYC details")
                ));
    }
}
