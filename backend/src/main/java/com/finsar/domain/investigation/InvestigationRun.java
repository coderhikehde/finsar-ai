package com.finsar.domain.investigation;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "investigation_runs")
public class InvestigationRun {

    @Id
    private UUID id;

    @Column(nullable = false, length = 32)
    private String accountNumber;

    @Column(nullable = false, length = 24)
    private String status;

    @Column(length = 64)
    private String typology;

    private Integer riskScore;

    private Long sarReportId;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    private LocalDateTime completedAt;

    public InvestigationRun() {
    }

    public InvestigationRun(UUID id, String accountNumber) {
        this.id = id;
        this.accountNumber = accountNumber;
        this.status = "RUNNING";
        this.createdAt = LocalDateTime.now();
    }

    public UUID getId() {
        return id;
    }

    public String getAccountNumber() {
        return accountNumber;
    }

    public String getStatus() {
        return status;
    }

    public String getTypology() {
        return typology;
    }

    public Integer getRiskScore() {
        return riskScore;
    }

    public Long getSarReportId() {
        return sarReportId;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getCompletedAt() {
        return completedAt;
    }

    public void complete(String typology, Integer riskScore, Long sarReportId) {
        this.typology = typology;
        this.riskScore = riskScore;
        this.sarReportId = sarReportId;
        this.status = "COMPLETED";
        this.completedAt = LocalDateTime.now();
    }

    public void fail() {
        this.status = "FAILED";
        this.completedAt = LocalDateTime.now();
    }
}
