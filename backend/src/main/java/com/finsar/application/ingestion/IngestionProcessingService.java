package com.finsar.application.ingestion;

import com.finsar.api.dto.IngestionDtos.TransactionIngestRequest;
import com.finsar.domain.Account;
import com.finsar.domain.Transaction;
import com.finsar.infrastructure.persistence.AccountRepository;
import com.finsar.infrastructure.persistence.TransactionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

@Service
public class IngestionProcessingService {

    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;
    private final IncrementalDetectionService incrementalDetectionService;

    public IngestionProcessingService(AccountRepository accountRepository,
                                      TransactionRepository transactionRepository,
                                      IncrementalDetectionService incrementalDetectionService) {
        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
        this.incrementalDetectionService = incrementalDetectionService;
    }

    @Transactional
    public void process(List<TransactionIngestRequest> requests) {
        List<Transaction> transactions = new ArrayList<>(requests.size());
        Set<String> affectedAccounts = new LinkedHashSet<>();

        for (TransactionIngestRequest request : requests) {
            Optional<Account> from = accountRepository.findByAccountNumber(request.fromAccount());
            Optional<Account> to = accountRepository.findByAccountNumber(request.toAccount());
            if (from.isEmpty() && to.isEmpty()) {
                throw new IllegalArgumentException(
                        "At least one side of the transaction must be a monitored account: "
                                + request.fromAccount() + " -> " + request.toAccount()
                );
            }

            Account primary = from.orElseGet(to::get);
            String counterparty = from.isPresent() ? request.toAccount() : request.fromAccount();
            LocalDateTime timestamp = request.timestamp() == null ? LocalDateTime.now() : request.timestamp();

            Transaction transaction = new Transaction(
                    request.fromAccount(),
                    request.toAccount(),
                    request.amount().setScale(2, RoundingMode.HALF_UP),
                    timestamp,
                    request.channel(),
                    request.flagReason(),
                    primary.getId(),
                    counterparty
            );
            transaction.setCounterpartyCountry(request.country());
            transactions.add(transaction);
            from.ifPresent(account -> affectedAccounts.add(account.getAccountNumber()));
            to.ifPresent(account -> affectedAccounts.add(account.getAccountNumber()));
        }

        transactionRepository.saveAll(transactions);
        incrementalDetectionService.rescoreAccounts(affectedAccounts);
    }
}
