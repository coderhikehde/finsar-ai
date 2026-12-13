package com.finsar.api.dto;

import com.finsar.domain.enums.AccountType;
import com.finsar.domain.enums.KycStatus;
import com.finsar.domain.enums.RiskStatus;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public final class AccountDtos {

    private static final String PAN_REGEX = "^$|^[A-Z]{5}[0-9]{4}[A-Z]$";
    private static final String ACCOUNT_REGEX = "^[A-Za-z0-9-]{5,32}$";

    private AccountDtos() {
    }

    public record CreateAccountRequest(
            @NotBlank @Pattern(regexp = ACCOUNT_REGEX,
                    message = "must be 5-32 letters, digits or hyphens") String accountNumber,
            @NotBlank @Size(max = 255) String holderName,
            @NotBlank @Size(max = 255) String occupation,
            @NotNull @DecimalMin("0.00") @Digits(integer = 16, fraction = 2) BigDecimal declaredMonthlyIncome,
            @NotNull @DecimalMin("0.00") @Digits(integer = 16, fraction = 2) BigDecimal currentBalance,
            RiskStatus riskStatus,
            AccountType accountType,
            @Pattern(regexp = PAN_REGEX, message = "must be a valid PAN, e.g. ABCDE1234F") String pan,
            KycStatus kycStatus
    ) {
    }

    public record UpdateAccountRequest(
            @NotBlank @Size(max = 255) String holderName,
            @NotBlank @Size(max = 255) String occupation,
            @NotNull @DecimalMin("0.00") @Digits(integer = 16, fraction = 2) BigDecimal declaredMonthlyIncome,
            @NotNull @DecimalMin("0.00") @Digits(integer = 16, fraction = 2) BigDecimal currentBalance,
            RiskStatus riskStatus,
            AccountType accountType,
            @Pattern(regexp = PAN_REGEX, message = "must be a valid PAN, e.g. ABCDE1234F") String pan,
            KycStatus kycStatus
    ) {
    }
}
