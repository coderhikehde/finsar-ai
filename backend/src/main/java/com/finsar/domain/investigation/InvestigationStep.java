package com.finsar.domain.investigation;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "investigation_steps")
public class InvestigationStep {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private UUID investigationId;

    @Column(nullable = false)
    private Integer stepNumber;

    @Column(nullable = false, length = 64)
    private String toolName;

    @Column(nullable = false, length = 4000)
    private String argumentsJson;

    @Column(nullable = false, length = 64)
    private String resultHash;

    @Column(nullable = false, length = 2000)
    private String resultSummary;

    @Column(nullable = false)
    private Integer estimatedTokens;

    @Column(nullable = false)
    private Long latencyMs;

    @Column(nullable = false, length = 24)
    private String status;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    public InvestigationStep() {
    }

    public InvestigationStep(UUID investigationId, Integer stepNumber, String toolName,
                             String argumentsJson, String resultHash, String resultSummary,
                             Integer estimatedTokens, Long latencyMs, String status) {
        this.investigationId = investigationId;
        this.stepNumber = stepNumber;
        this.toolName = toolName;
        this.argumentsJson = argumentsJson;
        this.resultHash = resultHash;
        this.resultSummary = resultSummary;
        this.estimatedTokens = estimatedTokens;
        this.latencyMs = latencyMs;
        this.status = status;
        this.createdAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public UUID getInvestigationId() {
        return investigationId;
    }

    public Integer getStepNumber() {
        return stepNumber;
    }

    public String getToolName() {
        return toolName;
    }

    public String getArgumentsJson() {
        return argumentsJson;
    }

    public String getResultHash() {
        return resultHash;
    }

    public String getResultSummary() {
        return resultSummary;
    }

    public Integer getEstimatedTokens() {
        return estimatedTokens;
    }

    public Long getLatencyMs() {
        return latencyMs;
    }

    public String getStatus() {
        return status;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
