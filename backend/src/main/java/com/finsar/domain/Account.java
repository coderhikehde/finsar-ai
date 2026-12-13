package com.finsar.domain;

import com.finsar.domain.enums.AccountType;
import com.finsar.domain.enums.KycStatus;
import com.finsar.domain.enums.RiskStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.SQLRestriction;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "accounts")
@SQLRestriction("deleted = false")
public class Account extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 32)
    private String accountNumber;

    @Column(nullable = false)
    private String holderName;

    @Column(nullable = false)
    private String occupation;

    @Column(nullable = false, precision = 18, scale = 2)
    private BigDecimal declaredMonthlyIncome;

    @Column(nullable = false, precision = 18, scale = 2)
    private BigDecimal currentBalance;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private RiskStatus riskStatus;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private AccountType accountType;

    @Column(length = 10)
    private String pan;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private KycStatus kycStatus;

    @Column(nullable = false)
    private boolean deleted;

    private LocalDateTime deletedAt;

    public Account() {
    }

    public Account(String accountNumber, String holderName, String occupation,
                   BigDecimal declaredMonthlyIncome, BigDecimal currentBalance, RiskStatus riskStatus) {
        this.accountNumber = accountNumber;
        this.holderName = holderName;
        this.occupation = occupation;
        this.declaredMonthlyIncome = declaredMonthlyIncome;
        this.currentBalance = currentBalance;
        this.riskStatus = riskStatus;
        this.accountType = AccountType.SAVINGS;
        this.kycStatus = KycStatus.PENDING;
        this.deleted = false;
    }

    public Long getId() {
        return id;
    }

    public String getAccountNumber() {
        return accountNumber;
    }

    public void setAccountNumber(String accountNumber) {
        this.accountNumber = accountNumber;
    }

    public String getHolderName() {
        return holderName;
    }

    public void setHolderName(String holderName) {
        this.holderName = holderName;
    }

    public String getOccupation() {
        return occupation;
    }

    public void setOccupation(String occupation) {
        this.occupation = occupation;
    }

    public BigDecimal getDeclaredMonthlyIncome() {
        return declaredMonthlyIncome;
    }

    public void setDeclaredMonthlyIncome(BigDecimal declaredMonthlyIncome) {
        this.declaredMonthlyIncome = declaredMonthlyIncome;
    }

    public BigDecimal getCurrentBalance() {
        return currentBalance;
    }

    public void setCurrentBalance(BigDecimal currentBalance) {
        this.currentBalance = currentBalance;
    }

    public RiskStatus getRiskStatus() {
        return riskStatus;
    }

    public void setRiskStatus(RiskStatus riskStatus) {
        this.riskStatus = riskStatus;
    }

    public AccountType getAccountType() {
        return accountType;
    }

    public void setAccountType(AccountType accountType) {
        this.accountType = accountType;
    }

    public String getPan() {
        return pan;
    }

    public void setPan(String pan) {
        this.pan = pan;
    }

    public KycStatus getKycStatus() {
        return kycStatus;
    }

    public void setKycStatus(KycStatus kycStatus) {
        this.kycStatus = kycStatus;
    }

    public boolean isDeleted() {
        return deleted;
    }

    public LocalDateTime getDeletedAt() {
        return deletedAt;
    }

    public void softDelete() {
        this.deleted = true;
        this.deletedAt = LocalDateTime.now();
    }
}
