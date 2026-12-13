package com.finsar.application;

import com.finsar.application.mapper.AmlMapper;
import com.finsar.domain.Account;
import com.finsar.domain.Transaction;
import com.finsar.domain.enums.Channel;
import com.finsar.domain.enums.RiskStatus;
import com.finsar.api.dto.AmlDtos.SimulationResultDto;
import com.finsar.api.dto.AmlDtos.TransactionDto;
import com.finsar.infrastructure.persistence.AccountRepository;
import com.finsar.infrastructure.persistence.TransactionRepository;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
public class SimulationService {

    private static final BigDecimal PAN_THRESHOLD = new BigDecimal("50000");

    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;

    public SimulationService(AccountRepository accountRepository, TransactionRepository transactionRepository) {
        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
    }

    @Transactional
    @CacheEvict(value = "kyc", allEntries = true)
    public SimulationResultDto simulate(String scenario) {
        String normalized = scenario == null ? "" : scenario.trim().toUpperCase();
        return switch (normalized) {
            case "SMURFING" -> simulateSmurfing();
            case "LAYERING" -> simulateLayering();
            default -> throw new IllegalArgumentException("Unknown scenario: " + scenario + ". Use SMURFING or LAYERING.");
        };
    }

    private SimulationResultDto simulateSmurfing() {
        Account account = requireAccount("10294");
        LocalDateTime now = LocalDateTime.now();
        List<Transaction> injected = new ArrayList<>();

        BigDecimal structuredAmount = new BigDecimal("49500.00");
        assertBelowThreshold(structuredAmount);
        for (int i = 0; i < 5; i++) {
            injected.add(new Transaction(
                    "MULE-EXT-0" + (i + 1),
                    account.getAccountNumber(),
                    structuredAmount,
                    now.minusMinutes(6).plusSeconds(i * 30L),
                    i % 2 == 0 ? Channel.UPI : Channel.IMPS,
                    "Structuring: ₹49,500 is immediately below the ₹50,000 PAN/CTR threshold",
                    account.getId(),
                    "MULE-EXT-0" + (i + 1)
            ));
        }
        injected.add(new Transaction(
                account.getAccountNumber(),
                "OFFSHORE-BENEFICIARY-77",
                new BigDecimal("245000.00"),
                now,
                Channel.SWIFT,
                "Rapid pass-through: consolidated outflow after five structured credits; 99.0% retention loss in 6 minutes",
                account.getId(),
                "OFFSHORE-BENEFICIARY-77"
        ));

        transactionRepository.saveAll(injected);
        account.setCurrentBalance(account.getCurrentBalance().add(new BigDecimal("2500.00")));
        if (account.getRiskStatus() != RiskStatus.FROZEN) {
            account.setRiskStatus(RiskStatus.UNDER_INVESTIGATION);
        }
        accountRepository.save(account);

        return new SimulationResultDto(
                "SMURFING",
                "Injected 5 structured UPI/IMPS credits of Rs.49,500 (Rs.2,47,500) into #10294 followed by a Rs.2,45,000 SWIFT transfer out 6 minutes later.",
                AmlMapper.account(account),
                injected.stream().map(AmlMapper::transaction).toList()
        );
    }

    private SimulationResultDto simulateLayering() {
        Account account = requireAccount("88310");
        LocalDateTime now = LocalDateTime.now();
        List<Transaction> injected = new ArrayList<>();

        String[] senders = {"SHELL-HK-01", "SHELL-DXB-02", "CYPRUS-NOMINEE-9", "BVI-HOLDCO-4"};
        for (int i = 0; i < senders.length; i++) {
            injected.add(new Transaction(
                    senders[i],
                    account.getAccountNumber(),
                    new BigDecimal("875000.00"),
                    now.minusMinutes(8).plusMinutes(i),
                    Channel.SWIFT,
                    "Cross-border shell inflow with incomplete beneficial ownership",
                    account.getId(),
                    senders[i]
            ));
        }

        String[] beneficiaries = {"BVI-HOLDCO-77", "CYPRUS-NOMINEE-12", "OFFSHORE-TRUST-88"};
        for (int i = 0; i < beneficiaries.length; i++) {
            injected.add(new Transaction(
                    account.getAccountNumber(),
                    beneficiaries[i],
                    new BigDecimal("1150000.00"),
                    now.minusMinutes(3).plusMinutes(i),
                    Channel.SWIFT,
                    "Layering: rapid onward transfer to high-risk offshore entity",
                    account.getId(),
                    beneficiaries[i]
            ));
        }

        transactionRepository.saveAll(injected);
        account.setCurrentBalance(account.getCurrentBalance().add(new BigDecimal("50000.00")));
        if (account.getRiskStatus() != RiskStatus.FROZEN) {
            account.setRiskStatus(RiskStatus.UNDER_INVESTIGATION);
        }
        accountRepository.save(account);

        return new SimulationResultDto(
                "LAYERING",
                "Injected Rs.35,00,000 of SWIFT shell inflows and Rs.34,50,000 of rapid onward layering transfers through #88310.",
                AmlMapper.account(account),
                injected.stream().map(AmlMapper::transaction).toList()
        );
    }

    private Account requireAccount(String accountNumber) {
        return accountRepository.findByAccountNumber(accountNumber)
                .orElseThrow(() -> new IllegalArgumentException("Account not found: " + accountNumber));
    }

    private void assertBelowThreshold(BigDecimal amount) {
        if (amount.compareTo(PAN_THRESHOLD) >= 0) {
            throw new IllegalArgumentException("Structured amount must remain below the PAN threshold");
        }
    }
}
