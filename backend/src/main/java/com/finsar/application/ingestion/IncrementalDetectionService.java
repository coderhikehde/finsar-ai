package com.finsar.application.ingestion;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.finsar.api.dto.AmlDtos.VelocityMetricsDto;
import com.finsar.application.AMLInvestigationTools;
import com.finsar.application.detection.AccountContext;
import com.finsar.application.detection.DetectionEngine;
import com.finsar.application.detection.DetectionResult;
import com.finsar.domain.Account;
import com.finsar.domain.Transaction;
import com.finsar.domain.alert.AmlAlert;
import com.finsar.domain.detection.Alert;
import com.finsar.domain.enums.RiskStatus;
import com.finsar.infrastructure.persistence.AccountRepository;
import com.finsar.infrastructure.persistence.AlertRepository;
import com.finsar.infrastructure.persistence.TransactionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;

@Service
public class IncrementalDetectionService {

    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;
    private final AlertRepository alertRepository;
    private final AMLInvestigationTools tools;
    private final DetectionEngine detectionEngine;
    private final ObjectMapper objectMapper;

    public IncrementalDetectionService(AccountRepository accountRepository,
                                       TransactionRepository transactionRepository,
                                       AlertRepository alertRepository,
                                       AMLInvestigationTools tools,
                                       DetectionEngine detectionEngine,
                                       ObjectMapper objectMapper) {
        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
        this.alertRepository = alertRepository;
        this.tools = tools;
        this.detectionEngine = detectionEngine;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public void rescoreAccounts(Collection<String> accountNumbers) {
        accountNumbers.stream().distinct().forEach(this::rescoreOne);
    }

    @Transactional
    public void rescoreAccount(String accountNumber) {
        rescoreOne(accountNumber);
    }

    private void rescoreOne(String accountNumber) {
        Account account = accountRepository.findByAccountNumber(accountNumber).orElse(null);
        if (account == null) {
            return;
        }
        VelocityMetricsDto metrics = tools.calculateVelocityAndStructuringMetrics(accountNumber);
        LocalDateTime windowStart = LocalDateTime.now().minusMinutes(metrics.windowMinutes());
        List<Transaction> burst = transactionRepository
                .findByFromAccountOrToAccountOrderByTimestampAsc(accountNumber, accountNumber)
                .stream()
                .filter(txn -> !txn.getTimestamp().isBefore(windowStart))
                .toList();
        DetectionResult result = detectionEngine.evaluate(new AccountContext(account, burst, metrics));

        for (Alert alert : result.alerts()) {
            if (alertRepository.existsByAccountNumberAndRuleIdAndStatus(accountNumber, alert.ruleId(), "OPEN")) {
                continue;
            }
            alertRepository.save(new AmlAlert(
                    account.getId(),
                    accountNumber,
                    alert.ruleId(),
                    alert.severity(),
                    alert.scoreContribution(),
                    alert.title(),
                    evidenceJson(alert),
                    alert.typology()
            ));
        }

        if (result.riskScore() >= 70 && account.getRiskStatus() == RiskStatus.NORMAL) {
            account.setRiskStatus(RiskStatus.UNDER_INVESTIGATION);
            accountRepository.save(account);
        }
    }

    private String evidenceJson(Alert alert) {
        try {
            return objectMapper.writeValueAsString(alert.evidence());
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("Unable to serialize alert evidence", exception);
        }
    }
}
