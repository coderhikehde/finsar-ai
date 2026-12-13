package com.finsar.api.account;

import com.finsar.api.dto.AccountDtos.CreateAccountRequest;
import com.finsar.api.dto.AccountDtos.UpdateAccountRequest;
import com.finsar.api.dto.AmlDtos.AccountDto;
import com.finsar.application.AccountOnboardingService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/accounts")
@PreAuthorize("isAuthenticated()")
@Tag(name = "Account Onboarding")
public class AccountOnboardingController {

    private final AccountOnboardingService accountOnboardingService;

    public AccountOnboardingController(AccountOnboardingService accountOnboardingService) {
        this.accountOnboardingService = accountOnboardingService;
    }

    @GetMapping("/{accountNumber}")
    public AccountDto get(@PathVariable String accountNumber) {
        return accountOnboardingService.get(accountNumber);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('SENIOR_ANALYST','ADMIN')")
    public AccountDto create(@Valid @RequestBody CreateAccountRequest request) {
        return accountOnboardingService.create(request);
    }

    @PutMapping("/{accountNumber}")
    @PreAuthorize("hasAnyRole('SENIOR_ANALYST','ADMIN')")
    public AccountDto update(@PathVariable String accountNumber,
                             @Valid @RequestBody UpdateAccountRequest request) {
        return accountOnboardingService.update(accountNumber, request);
    }

    @DeleteMapping("/{accountNumber}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void delete(@PathVariable String accountNumber) {
        accountOnboardingService.softDelete(accountNumber);
    }
}
