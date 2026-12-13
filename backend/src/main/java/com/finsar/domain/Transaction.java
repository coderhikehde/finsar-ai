package com.finsar.domain;

import com.finsar.domain.enums.Channel;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "transactions", indexes = {
        @Index(name = "idx_txn_from", columnList = "from_account"),
        @Index(name = "idx_txn_to", columnList = "to_account"),
        @Index(name = "idx_txn_ts", columnList = "txn_timestamp")
})
public class Transaction extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "from_account", nullable = false, length = 64)
    private String fromAccount;

    @Column(name = "to_account", nullable = false, length = 64)
    private String toAccount;

    @Column(nullable = false, precision = 18, scale = 2)
    private BigDecimal amount;

    @Column(name = "txn_timestamp", nullable = false)
    private LocalDateTime timestamp;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Channel channel;

    @Column(length = 512)
    private String flagReason;

    @Column(name = "account_id")
    private Long accountId;

    @Column(length = 64)
    private String counterparty;

    @Column(length = 56)
    private String counterpartyCountry;

    public Transaction() {
    }

    public Transaction(String fromAccount, String toAccount, BigDecimal amount,
                       LocalDateTime timestamp, Channel channel, String flagReason) {
        this(fromAccount, toAccount, amount, timestamp, channel, flagReason, null, null);
    }

    public Transaction(String fromAccount, String toAccount, BigDecimal amount,
                       LocalDateTime timestamp, Channel channel, String flagReason,
                       Long accountId, String counterparty) {
        this.fromAccount = fromAccount;
        this.toAccount = toAccount;
        this.amount = amount;
        this.timestamp = timestamp;
        this.channel = channel;
        this.flagReason = flagReason;
        this.accountId = accountId;
        this.counterparty = counterparty;
    }

    public Long getId() {
        return id;
    }

    public String getFromAccount() {
        return fromAccount;
    }

    public void setFromAccount(String fromAccount) {
        this.fromAccount = fromAccount;
    }

    public String getToAccount() {
        return toAccount;
    }

    public void setToAccount(String toAccount) {
        this.toAccount = toAccount;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public void setAmount(BigDecimal amount) {
        this.amount = amount;
    }

    public LocalDateTime getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(LocalDateTime timestamp) {
        this.timestamp = timestamp;
    }

    public Channel getChannel() {
        return channel;
    }

    public void setChannel(Channel channel) {
        this.channel = channel;
    }

    public String getFlagReason() {
        return flagReason;
    }

    public void setFlagReason(String flagReason) {
        this.flagReason = flagReason;
    }

    public Long getAccountId() {
        return accountId;
    }

    public void setAccountId(Long accountId) {
        this.accountId = accountId;
    }

    public String getCounterparty() {
        return counterparty;
    }

    public void setCounterparty(String counterparty) {
        this.counterparty = counterparty;
    }

    public String getCounterpartyCountry() {
        return counterpartyCountry;
    }

    public void setCounterpartyCountry(String counterpartyCountry) {
        this.counterpartyCountry = counterpartyCountry;
    }
}
