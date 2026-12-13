package com.finsar.application.detection;

import com.finsar.api.dto.AmlDtos.VelocityMetricsDto;
import com.finsar.domain.Account;
import com.finsar.domain.Transaction;

import java.util.List;

public record AccountContext(
        Account account,
        List<Transaction> windowTransactions,
        VelocityMetricsDto metrics
) {
    public AccountContext {
        windowTransactions = List.copyOf(windowTransactions);
    }
}
