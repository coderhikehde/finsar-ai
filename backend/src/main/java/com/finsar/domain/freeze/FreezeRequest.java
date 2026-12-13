package com.finsar.domain.freeze;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "freeze_requests")
public class FreezeRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long accountId;

    @Column(nullable = false, length = 32)
    private String accountNumber;

    @Column(nullable = false, length = 1000)
    private String reason;

    @Column(nullable = false, length = 64)
    private String requestedBy;

    @Column(nullable = false)
    private LocalDateTime requestedAt;

    @Column(nullable = false, length = 16)
    private String status;

    @Column(length = 64)
    private String decidedBy;

    private LocalDateTime decidedAt;

    @Column(length = 1000)
    private String decisionComment;

    public FreezeRequest() {
    }

    public FreezeRequest(Long accountId, String accountNumber, String reason, String requestedBy) {
        this.accountId = accountId;
        this.accountNumber = accountNumber;
        this.reason = reason;
        this.requestedBy = requestedBy;
        this.status = "PENDING";
    }

    @PrePersist
    void onCreate() {
        if (requestedAt == null) {
            requestedAt = LocalDateTime.now();
        }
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

    public String getReason() {
        return reason;
    }

    public String getRequestedBy() {
        return requestedBy;
    }

    public LocalDateTime getRequestedAt() {
        return requestedAt;
    }

    public String getStatus() {
        return status;
    }

    public String getDecidedBy() {
        return decidedBy;
    }

    public LocalDateTime getDecidedAt() {
        return decidedAt;
    }

    public String getDecisionComment() {
        return decisionComment;
    }

    public void decide(String status, String decidedBy, String decisionComment) {
        this.status = status;
        this.decidedBy = decidedBy;
        this.decidedAt = LocalDateTime.now();
        this.decisionComment = decisionComment;
    }
}
