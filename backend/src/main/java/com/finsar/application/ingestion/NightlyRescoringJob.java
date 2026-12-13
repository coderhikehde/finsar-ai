package com.finsar.application.ingestion;

import com.finsar.infrastructure.persistence.AccountRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class NightlyRescoringJob {

    private static final Logger log = LoggerFactory.getLogger(NightlyRescoringJob.class);

    private final AccountRepository accountRepository;
    private final IncrementalDetectionService detectionService;

    public NightlyRescoringJob(AccountRepository accountRepository, IncrementalDetectionService detectionService) {
        this.accountRepository = accountRepository;
        this.detectionService = detectionService;
    }

    @Scheduled(cron = "${finsar.detection.rescoring-cron:0 0 2 * * *}")
    public void rescoreAllAccounts() {
        log.info("Starting nightly AML re-scoring");
        accountRepository.findAll().forEach(account -> {
            try {
                detectionService.rescoreAccount(account.getAccountNumber());
            } catch (Exception exception) {
                log.error("Nightly re-scoring failed for account {}", account.getAccountNumber(), exception);
            }
        });
        log.info("Nightly AML re-scoring complete");
    }
}
