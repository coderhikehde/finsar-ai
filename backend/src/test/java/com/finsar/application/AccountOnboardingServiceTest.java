package com.finsar.application;

import com.finsar.api.dto.AccountDtos.CreateAccountRequest;
import com.finsar.api.dto.AccountDtos.UpdateAccountRequest;
import com.finsar.api.dto.AmlDtos.AccountDto;
import com.finsar.domain.Account;
import com.finsar.domain.enums.RiskStatus;
import com.finsar.infrastructure.persistence.AccountRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AccountOnboardingServiceTest {

    @Test
    void createsAnAccountWithScaleTwoMoneyAndNormalRisk() {
        AccountRepository repository = mock(AccountRepository.class);
        when(repository.findByAccountNumber("77777")).thenReturn(Optional.empty());
        when(repository.save(any(Account.class))).thenAnswer(invocation -> invocation.getArgument(0));
        AccountOnboardingService service = new AccountOnboardingService(repository);

        AccountDto result = service.create(new CreateAccountRequest(
                "77777", "Test Customer", "Salaried Software Engineer",
                new BigDecimal("120000.123"), new BigDecimal("5000.1"), null,
                com.finsar.domain.enums.AccountType.SAVINGS, "ABCDE1234F", com.finsar.domain.enums.KycStatus.VERIFIED
        ));

        assertEquals("77777", result.accountNumber());
        assertEquals("NORMAL", result.riskStatus());
        assertEquals(new BigDecimal("120000.12"), result.declaredMonthlyIncome());
        assertEquals(new BigDecimal("5000.10"), result.currentBalance());
    }

    @Test
    void rejectsDuplicateAccountNumber() {
        AccountRepository repository = mock(AccountRepository.class);
        when(repository.findByAccountNumber("10294")).thenReturn(Optional.of(new Account(
                "10294", "Aarav Sharma", "College Student",
                new BigDecimal("5000.00"), new BigDecimal("2100.00"), RiskStatus.NORMAL
        )));
        AccountOnboardingService service = new AccountOnboardingService(repository);

        assertThrows(IllegalArgumentException.class, () -> service.create(new CreateAccountRequest(
                "10294", "Duplicate", "Student",
                new BigDecimal("1000.00"), new BigDecimal("100.00"), RiskStatus.NORMAL,
                com.finsar.domain.enums.AccountType.SAVINGS, "", com.finsar.domain.enums.KycStatus.PENDING
        )));
    }

    @Test
    void updatesKycAndRiskStatus() {
        AccountRepository repository = mock(AccountRepository.class);
        Account existing = new Account(
                "10294", "Aarav Sharma", "College Student",
                new BigDecimal("5000.00"), new BigDecimal("2100.00"), RiskStatus.NORMAL
        );
        when(repository.findByAccountNumber("10294")).thenReturn(Optional.of(existing));
        when(repository.save(any(Account.class))).thenAnswer(invocation -> invocation.getArgument(0));
        AccountOnboardingService service = new AccountOnboardingService(repository);

        service.update("10294", new UpdateAccountRequest(
                "Aarav Sharma", "Salaried Software Engineer",
                new BigDecimal("95000.00"), new BigDecimal("45000.00"), RiskStatus.UNDER_INVESTIGATION,
                com.finsar.domain.enums.AccountType.SAVINGS, null, com.finsar.domain.enums.KycStatus.VERIFIED
        ));

        ArgumentCaptor<Account> captor = ArgumentCaptor.forClass(Account.class);
        verify(repository).save(captor.capture());
        assertEquals("Salaried Software Engineer", captor.getValue().getOccupation());
        assertEquals(RiskStatus.UNDER_INVESTIGATION, captor.getValue().getRiskStatus());
    }
}
