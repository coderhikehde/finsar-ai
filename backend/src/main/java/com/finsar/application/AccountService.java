package com.finsar.application;

import com.finsar.api.dto.AmlDtos.AccountFeedDto;
import com.finsar.api.dto.AmlDtos.SystemStatusDto;
import com.finsar.application.mapper.AmlMapper;
import com.finsar.infrastructure.ai.LlmSynthesisService;
import com.finsar.infrastructure.persistence.AccountRepository;
import com.finsar.infrastructure.persistence.TransactionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AccountService {

    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;
    private final LlmSynthesisService llmSynthesisService;

    public AccountService(AccountRepository accountRepository,
                          TransactionRepository transactionRepository,
                          LlmSynthesisService llmSynthesisService) {
        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
        this.llmSynthesisService = llmSynthesisService;
    }

    @Transactional(readOnly = true)
    public AccountFeedDto getAccountFeed() {
        return new AccountFeedDto(
                accountRepository.findAll().stream().map(AmlMapper::account).toList(),
                transactionRepository.findTop60ByOrderByTimestampDesc().stream()
                        .map(AmlMapper::transaction)
                        .toList(),
                new SystemStatusDto(
                        "SPRING_BOOT_3_JAVA_21",
                        "ACTIVE",
                        "ONLINE",
                        "v2024.2",
                        llmSynthesisService.activeMode()
                )
        );
    }

}
