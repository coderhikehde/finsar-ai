package com.finsar.application.demo;

import com.finsar.api.dto.DemoDtos.DemoResetResponse;
import com.finsar.api.dto.DemoDtos.DemoScenarioDto;
import com.finsar.application.SimulationService;
import com.finsar.application.ingestion.IncrementalDetectionService;
import com.finsar.domain.Account;
import com.finsar.domain.Transaction;
import com.finsar.domain.enums.Channel;
import com.finsar.domain.enums.RiskStatus;
import com.finsar.infrastructure.config.DemoProperties;
import com.finsar.infrastructure.persistence.AccountRepository;
import com.finsar.infrastructure.persistence.AlertRepository;
import com.finsar.infrastructure.persistence.FreezeRequestRepository;
import com.finsar.infrastructure.persistence.IdempotencyRepository;
import com.finsar.infrastructure.persistence.InvestigationRunRepository;
import com.finsar.infrastructure.persistence.InvestigationStepRepository;
import com.finsar.infrastructure.persistence.SARReportRepository;
import com.finsar.infrastructure.persistence.SarTransitionRepository;
import com.finsar.infrastructure.persistence.TransactionRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Restores the public demo to a known state: the three seeded accounts with
 * baseline activity, the smurfing scenario on #10294, the layering scenario on
 * #88310 and a clean salaried account (#44912) for false-positive comparison.
 * Users, refresh tokens and the append-only audit log are preserved.
 */
@Service
public class DemoResetService {

    private final DemoProperties demoProperties;
    private final SimulationService simulationService;
    private final IncrementalDetectionService incrementalDetectionService;
    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;
    private final SARReportRepository sarReportRepository;
    private final SarTransitionRepository sarTransitionRepository;
    private final AlertRepository alertRepository;
    private final InvestigationRunRepository investigationRunRepository;
    private final InvestigationStepRepository investigationStepRepository;
    private final FreezeRequestRepository freezeRequestRepository;
    private final IdempotencyRepository idempotencyRepository;

    public DemoResetService(DemoProperties demoProperties,
                            SimulationService simulationService,
                            IncrementalDetectionService incrementalDetectionService,
                            AccountRepository accountRepository,
                            TransactionRepository transactionRepository,
                            SARReportRepository sarReportRepository,
                            SarTransitionRepository sarTransitionRepository,
                            AlertRepository alertRepository,
                            InvestigationRunRepository investigationRunRepository,
                            InvestigationStepRepository investigationStepRepository,
                            FreezeRequestRepository freezeRequestRepository,
                            IdempotencyRepository idempotencyRepository) {
        this.demoProperties = demoProperties;
        this.simulationService = simulationService;
        this.incrementalDetectionService = incrementalDetectionService;
        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
        this.sarReportRepository = sarReportRepository;
        this.sarTransitionRepository = sarTransitionRepository;
        this.alertRepository = alertRepository;
        this.investigationRunRepository = investigationRunRepository;
        this.investigationStepRepository = investigationStepRepository;
        this.freezeRequestRepository = freezeRequestRepository;
        this.idempotencyRepository = idempotencyRepository;
    }

    @Transactional
    public DemoResetResponse reset() {
        if (!demoProperties.enabled()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                    "Demo reset is disabled because DEMO_MODE is not enabled");
        }

        // Dependent business data first; users, refresh tokens and audit_log are preserved.
        freezeRequestRepository.deleteAllInBatch();
        sarTransitionRepository.deleteAllInBatch();
        sarReportRepository.deleteAllInBatch();
        alertRepository.deleteAllInBatch();
        investigationStepRepository.deleteAllInBatch();
        investigationRunRepository.deleteAllInBatch();
        transactionRepository.deleteAllInBatch();
        accountRepository.deleteAllInBatch();
        idempotencyRepository.deleteAllInBatch();

        LocalDateTime now = LocalDateTime.now();
        Account smurfing = accountRepository.save(new Account(
                "10294", "Aarav Sharma", "College Student",
                new BigDecimal("5000.00"), new BigDecimal("2100.00"), RiskStatus.NORMAL));
        Account layering = accountRepository.save(new Account(
                "88310", "Nexus Exports Pvt Ltd", "Shell Corp",
                new BigDecimal("250000.00"), new BigDecimal("820000.00"), RiskStatus.NORMAL));
        Account benign = accountRepository.save(new Account(
                "44912", "Priya Nair", "Salaried Software Engineer",
                new BigDecimal("185000.00"), new BigDecimal("425000.00"), RiskStatus.NORMAL));

        transactionRepository.saveAll(List.of(
                transaction("CAMPUS-CANTEEN", smurfing, "180.00", now.minusDays(4), Channel.UPI, null),
                transaction("FRIEND-RAHUL", smurfing, "1200.00", now.minusDays(3).minusHours(2), Channel.UPI, null),
                transaction(smurfing, "BOOKSTORE-88", "740.00", now.minusDays(2), Channel.UPI, null),
                transaction(smurfing, "HOSTEL-MESS", "900.00", now.minusHours(5), Channel.IMPS, null),
                transaction("GLOBAL-BUYER-LLC", layering, "1250000.00", now.minusDays(6), Channel.SWIFT,
                        "Export receipt - invoice NX-4471"),
                transaction(layering, "SUPPLIER-SHENZHEN", "980000.00", now.minusDays(5).minusHours(4), Channel.SWIFT,
                        "Trade payment - invoice NX-4470"),
                transaction(layering, "OPERATING-COSTS", "120000.00", now.minusHours(8), Channel.NEFT,
                        "Payroll and office costs"),
                transaction("EMPLOYER-TECH-INDIA", benign, "185000.00", now.minusDays(5), Channel.NEFT,
                        "Monthly salary credit"),
                transaction(benign, "LANDLORD-BLR", "45000.00", now.minusDays(4), Channel.IMPS,
                        "Monthly rent"),
                transaction(benign, "MUTUAL-FUND-SIP", "30000.00", now.minusDays(3), Channel.NEFT,
                        "SIP investment"),
                transaction(benign, "GROCERY-MART", "6200.00", now.minusHours(6), Channel.UPI, null)
        ));

        simulationService.simulate("SMURFING");
        simulationService.simulate("LAYERING");
        // Populate the Alerts queue so the demo can start from a triage alert.
        incrementalDetectionService.rescoreAccounts(List.of("10294", "88310", "44912"));

        return new DemoResetResponse(
                "RESET",
                "Demo data reseeded: smurfing, layering and benign false-positive scenarios are ready.",
                List.of(
                        new DemoScenarioDto("Smurfing", "10294", "SMURFING_STRUCTURING",
                                "Five structured ₹49,500 credits followed by a consolidated offshore outflow."),
                        new DemoScenarioDto("Layering", "88310", "RAPID_LAYERING",
                                "SWIFT shell inflows followed by rapid onward transfers to offshore beneficiaries."),
                        new DemoScenarioDto("Benign false positive", "44912", "NONE",
                                "Salaried engineer with ordinary salary, rent, SIP and grocery activity.")
                ),
                Instant.now().toString()
        );
    }

    private Transaction transaction(String from, Account account, String amount, LocalDateTime timestamp,
                                    Channel channel, String flagReason) {
        return new Transaction(from, account.getAccountNumber(), new BigDecimal(amount), timestamp,
                channel, flagReason, account.getId(), from);
    }

    private Transaction transaction(Account account, String to, String amount, LocalDateTime timestamp,
                                    Channel channel, String flagReason) {
        return new Transaction(account.getAccountNumber(), to, new BigDecimal(amount), timestamp,
                channel, flagReason, account.getId(), to);
    }
}
