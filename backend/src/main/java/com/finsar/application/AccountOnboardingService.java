package com.finsar.application;

import com.finsar.api.dto.AccountDtos.CreateAccountRequest;
import com.finsar.api.dto.AccountDtos.UpdateAccountRequest;
import com.finsar.api.dto.AmlDtos.AccountDto;
import com.finsar.application.mapper.AmlMapper;
import com.finsar.domain.Account;
import com.finsar.domain.enums.AccountType;
import com.finsar.domain.enums.KycStatus;
import com.finsar.domain.enums.RiskStatus;
import com.finsar.infrastructure.persistence.AccountRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.RoundingMode;
import java.util.Locale;

@Service
public class AccountOnboardingService {

    private final AccountRepository accountRepository;

    public AccountOnboardingService(AccountRepository accountRepository) {
        this.accountRepository = accountRepository;
    }

    @Transactional
    public AccountDto create(CreateAccountRequest request) {
        if (accountRepository.findByAccountNumber(request.accountNumber()).isPresent()) {
            throw new IllegalArgumentException("Account already exists: " + request.accountNumber());
        }
        Account account = new Account(
                request.accountNumber(),
                request.holderName(),
                request.occupation(),
                request.declaredMonthlyIncome().setScale(2, RoundingMode.HALF_UP),
                request.currentBalance().setScale(2, RoundingMode.HALF_UP),
                request.riskStatus() == null ? RiskStatus.NORMAL : request.riskStatus()
        );
        account.setAccountType(request.accountType() == null ? AccountType.SAVINGS : request.accountType());
        account.setKycStatus(request.kycStatus() == null ? KycStatus.PENDING : request.kycStatus());
        account.setPan(normalizePan(request.pan()));
        return AmlMapper.account(accountRepository.save(account));
    }

    @Transactional
    public AccountDto update(String accountNumber, UpdateAccountRequest request) {
        Account account = requireAccount(accountNumber);
        account.setHolderName(request.holderName());
        account.setOccupation(request.occupation());
        account.setDeclaredMonthlyIncome(request.declaredMonthlyIncome().setScale(2, RoundingMode.HALF_UP));
        account.setCurrentBalance(request.currentBalance().setScale(2, RoundingMode.HALF_UP));
        if (request.riskStatus() != null) {
            account.setRiskStatus(request.riskStatus());
        }
        if (request.accountType() != null) {
            account.setAccountType(request.accountType());
        }
        if (request.kycStatus() != null) {
            account.setKycStatus(request.kycStatus());
        }
        if (request.pan() != null) {
            account.setPan(normalizePan(request.pan()));
        }
        return AmlMapper.account(accountRepository.save(account));
    }

    @Transactional
    public void softDelete(String accountNumber) {
        Account account = requireAccount(accountNumber);
        account.softDelete();
        accountRepository.save(account);
    }

    @Transactional(readOnly = true)
    public AccountDto get(String accountNumber) {
        return AmlMapper.account(requireAccount(accountNumber));
    }

    private String normalizePan(String pan) {
        if (pan == null || pan.isBlank()) {
            return null;
        }
        return pan.trim().toUpperCase(Locale.ROOT);
    }

    private Account requireAccount(String accountNumber) {
        return accountRepository.findByAccountNumber(accountNumber)
                .orElseThrow(() -> new IllegalArgumentException("Account not found: " + accountNumber));
    }
}
