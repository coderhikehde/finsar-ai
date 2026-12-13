package com.finsar.domain;

import com.finsar.domain.enums.SarStatus;
import com.finsar.domain.enums.Typology;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;

@Entity
@Table(name = "sar_reports")
public class SARReport extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long accountId;

    @Column(nullable = false, length = 32)
    private String accountNumber;

    @Column(nullable = false, unique = true, length = 32)
    private String referenceNumber;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 64)
    private Typology typology;

    @Column(nullable = false)
    private Integer riskScore;

    @Column(nullable = false, precision = 18, scale = 2)
    private BigDecimal actualInflow;

    @Column(nullable = false, precision = 18, scale = 2)
    private BigDecimal actualOutflow;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal incomeMultiple;

    @Column(nullable = false, precision = 8, scale = 2)
    private BigDecimal retentionMinutes;

    @Column(nullable = false, precision = 8, scale = 2)
    private BigDecimal retentionPercent;

    @Column(nullable = false)
    private Integer structuredCount;

    @Column(nullable = false)
    private Integer windowMinutes;

    @Column(nullable = false, length = 8000)
    private String citedRbiClause;

    @Column(nullable = false, length = 8000)
    private String sqlEvidenceSummary;

    @Column(nullable = false, length = 12000)
    private String narrativeReport;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private SarStatus status;

    public SARReport() {
    }

    public SARReport(Long accountId, String accountNumber, String referenceNumber, Typology typology,
                     Integer riskScore, BigDecimal actualInflow, BigDecimal actualOutflow,
                     BigDecimal incomeMultiple, BigDecimal retentionMinutes, BigDecimal retentionPercent,
                     Integer structuredCount, Integer windowMinutes, String citedRbiClause,
                     String sqlEvidenceSummary, String narrativeReport, SarStatus status) {
        this.accountId = accountId;
        this.accountNumber = accountNumber;
        this.referenceNumber = referenceNumber;
        this.typology = typology;
        this.riskScore = riskScore;
        this.actualInflow = actualInflow;
        this.actualOutflow = actualOutflow;
        this.incomeMultiple = incomeMultiple;
        this.retentionMinutes = retentionMinutes;
        this.retentionPercent = retentionPercent;
        this.structuredCount = structuredCount;
        this.windowMinutes = windowMinutes;
        this.citedRbiClause = citedRbiClause;
        this.sqlEvidenceSummary = sqlEvidenceSummary;
        this.narrativeReport = narrativeReport;
        this.status = status;
    }

    public Long getId() {
        return id;
    }

    public Long getAccountId() {
        return accountId;
    }

    public void setAccountId(Long accountId) {
        this.accountId = accountId;
    }

    public String getAccountNumber() {
        return accountNumber;
    }

    public void setAccountNumber(String accountNumber) {
        this.accountNumber = accountNumber;
    }

    public String getReferenceNumber() {
        return referenceNumber;
    }

    public void setReferenceNumber(String referenceNumber) {
        this.referenceNumber = referenceNumber;
    }

    public Typology getTypology() {
        return typology;
    }

    public void setTypology(Typology typology) {
        this.typology = typology;
    }

    public Integer getRiskScore() {
        return riskScore;
    }

    public void setRiskScore(Integer riskScore) {
        this.riskScore = riskScore;
    }

    public BigDecimal getActualInflow() {
        return actualInflow;
    }

    public BigDecimal getActualOutflow() {
        return actualOutflow;
    }

    public BigDecimal getIncomeMultiple() {
        return incomeMultiple;
    }

    public BigDecimal getRetentionMinutes() {
        return retentionMinutes;
    }

    public BigDecimal getRetentionPercent() {
        return retentionPercent;
    }

    public Integer getStructuredCount() {
        return structuredCount;
    }

    public Integer getWindowMinutes() {
        return windowMinutes;
    }

    public String getCitedRbiClause() {
        return citedRbiClause;
    }

    public void setCitedRbiClause(String citedRbiClause) {
        this.citedRbiClause = citedRbiClause;
    }

    public String getSqlEvidenceSummary() {
        return sqlEvidenceSummary;
    }

    public void setSqlEvidenceSummary(String sqlEvidenceSummary) {
        this.sqlEvidenceSummary = sqlEvidenceSummary;
    }

    public String getNarrativeReport() {
        return narrativeReport;
    }

    public void setNarrativeReport(String narrativeReport) {
        this.narrativeReport = narrativeReport;
    }

    public SarStatus getStatus() {
        return status;
    }

    public void setStatus(SarStatus status) {
        this.status = status;
    }
}
