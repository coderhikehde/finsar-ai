package com.finsar.domain.alert;

import com.finsar.domain.AuditableEntity;
import com.finsar.domain.detection.Severity;
import com.finsar.domain.enums.Typology;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "alerts")
public class AmlAlert extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long accountId;

    @Column(nullable = false, length = 32)
    private String accountNumber;

    @Column(nullable = false, length = 32)
    private String ruleId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Severity severity;

    @Column(nullable = false)
    private Integer scoreContribution;

    @Column(nullable = false)
    private String title;

    @Column(nullable = false, length = 4000)
    private String evidenceJson;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 64)
    private Typology typology;

    @Column(nullable = false, length = 16)
    private String status;

    public AmlAlert() {
    }

    public AmlAlert(Long accountId, String accountNumber, String ruleId, Severity severity,
                    Integer scoreContribution, String title, String evidenceJson, Typology typology) {
        this.accountId = accountId;
        this.accountNumber = accountNumber;
        this.ruleId = ruleId;
        this.severity = severity;
        this.scoreContribution = scoreContribution;
        this.title = title;
        this.evidenceJson = evidenceJson;
        this.typology = typology;
        this.status = "OPEN";
    }

    public Long getId() {
        return id;
    }

    public Long getAccountId() {
        return accountId;
    }

    public String getAccountNumber() {
        return accountNumber;
    }

    public String getRuleId() {
        return ruleId;
    }

    public Severity getSeverity() {
        return severity;
    }

    public Integer getScoreContribution() {
        return scoreContribution;
    }

    public String getTitle() {
        return title;
    }

    public String getEvidenceJson() {
        return evidenceJson;
    }

    public Typology getTypology() {
        return typology;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
