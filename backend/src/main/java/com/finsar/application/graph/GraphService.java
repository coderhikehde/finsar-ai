package com.finsar.application.graph;

import com.finsar.api.dto.GraphDtos.AccountGraphDto;
import com.finsar.api.dto.GraphDtos.ShortestPathDto;
import com.finsar.domain.Account;
import com.finsar.infrastructure.persistence.AccountRepository;
import com.finsar.infrastructure.persistence.TransactionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class GraphService {

    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;
    private final GraphAnalyzer graphAnalyzer;

    public GraphService(AccountRepository accountRepository,
                        TransactionRepository transactionRepository,
                        GraphAnalyzer graphAnalyzer) {
        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
        this.graphAnalyzer = graphAnalyzer;
    }

    @Transactional(readOnly = true)
    public AccountGraphDto accountGraph(String accountIdentifier, int depth) {
        Account account = resolveAccount(accountIdentifier);
        int boundedDepth = Math.max(1, Math.min(5, depth));
        return graphAnalyzer.analyze(
                account.getAccountNumber(),
                boundedDepth,
                transactionRepository.findAll()
        );
    }

    @Transactional(readOnly = true)
    public ShortestPathDto shortestPath(String source, String sink) {
        return graphAnalyzer.shortestPath(source, sink, transactionRepository.findAll());
    }

    private Account resolveAccount(String identifier) {
        return accountRepository.findByAccountNumber(identifier)
                .orElseGet(() -> {
                    try {
                        return accountRepository.findById(Long.parseLong(identifier))
                                .orElseThrow(() -> new IllegalArgumentException("Account not found: " + identifier));
                    } catch (NumberFormatException exception) {
                        throw new IllegalArgumentException("Account not found: " + identifier);
                    }
                });
    }
}
