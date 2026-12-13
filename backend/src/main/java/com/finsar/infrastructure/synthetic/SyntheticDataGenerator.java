package com.finsar.infrastructure.synthetic;

import com.finsar.domain.Account;
import com.finsar.domain.Transaction;
import com.finsar.domain.enums.Channel;
import com.finsar.domain.enums.RiskStatus;
import com.finsar.infrastructure.persistence.AccountRepository;
import com.finsar.infrastructure.persistence.TransactionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;

/**
 * Profile-gated demo dataset generator. Activate with --spring.profiles.active=synthetic.
 * It is intentionally not part of the default runtime path.
 */
@Component
@Profile("synthetic")
public class SyntheticDataGenerator implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(SyntheticDataGenerator.class);
    private static final int ACCOUNT_COUNT = 50;
    private static final int TRANSACTIONS_PER_ACCOUNT = 400;

    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;

    public SyntheticDataGenerator(AccountRepository accountRepository, TransactionRepository transactionRepository) {
        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (accountRepository.findByAccountNumber("90001").isPresent()) {
            log.info("Synthetic dataset already present; skipping generation");
            return;
        }

        Random random = new Random(4242);
        LocalDateTime now = LocalDateTime.now();
        List<Account> accounts = new ArrayList<>(ACCOUNT_COUNT);
        String[] occupations = {"College Student", "Salaried Software Engineer", "Shell Corp", "Business Owner", "Retired"};
        for (int i = 0; i < ACCOUNT_COUNT; i++) {
            int declaredIncome = 5000 + random.nextInt(240000);
            accounts.add(new Account(
                    String.valueOf(90001 + i),
                    "Synthetic Customer " + (i + 1),
                    occupations[i % occupations.length],
                    BigDecimal.valueOf(declaredIncome).setScale(2, RoundingMode.HALF_UP),
                    BigDecimal.valueOf(25000 + random.nextInt(900000)).setScale(2, RoundingMode.HALF_UP),
                    RiskStatus.NORMAL
            ));
        }
        accountRepository.saveAll(accounts);

        List<Transaction> transactions = new ArrayList<>(ACCOUNT_COUNT * TRANSACTIONS_PER_ACCOUNT + 40);
        for (Account account : accounts) {
            for (int i = 0; i < TRANSACTIONS_PER_ACCOUNT; i++) {
                boolean incoming = random.nextBoolean();
                String counterparty = "SYN-CP-" + (1000 + random.nextInt(300));
                BigDecimal amount = BigDecimal.valueOf(100 + random.nextInt(39900))
                        .setScale(2, RoundingMode.HALF_UP);
                LocalDateTime timestamp = now.minusDays(random.nextInt(90))
                        .minusMinutes(random.nextInt(1440))
                        .minusSeconds(random.nextInt(60));
                Channel channel = random.nextDouble() < 0.08 ? Channel.SWIFT : Channel.values()[random.nextInt(3)];
                transactions.add(new Transaction(
                        incoming ? counterparty : account.getAccountNumber(),
                        incoming ? account.getAccountNumber() : counterparty,
                        amount,
                        timestamp,
                        channel,
                        null,
                        account.getId(),
                        counterparty
                ));
            }
        }

        for (int i = 0; i < 3; i++) {
            Account account = accounts.get(i);
            for (int j = 0; j < 5; j++) {
                transactions.add(new Transaction(
                        "SYN-MULE-EXT-" + (j + 1),
                        account.getAccountNumber(),
                        new BigDecimal("49500.00"),
                        now.minusMinutes(6).plusSeconds(j * 20L),
                        j % 2 == 0 ? Channel.UPI : Channel.IMPS,
                        "Synthetic structuring injection",
                        account.getId(),
                        "SYN-MULE-EXT-" + (j + 1)
                ));
            }
            transactions.add(new Transaction(
                    account.getAccountNumber(),
                    "SYN-OFFSHORE-BENEFICIARY",
                    new BigDecimal("245000.00"),
                    now,
                    Channel.SWIFT,
                    "Synthetic rapid pass-through injection",
                    account.getId(),
                    "SYN-OFFSHORE-BENEFICIARY"
            ));
        }

        for (int i = 10; i < 13; i++) {
            Account account = accounts.get(i);
            for (int j = 0; j < 4; j++) {
                transactions.add(new Transaction(
                        "SYN-SHELL-IN-" + (j + 1),
                        account.getAccountNumber(),
                        new BigDecimal("875000.00"),
                        now.minusMinutes(8).plusMinutes(j),
                        Channel.SWIFT,
                        "Synthetic layering inflow",
                        account.getId(),
                        "SYN-SHELL-IN-" + (j + 1)
                ));
            }
            for (int j = 0; j < 3; j++) {
                transactions.add(new Transaction(
                        account.getAccountNumber(),
                        "SYN-SHELL-OUT-" + (j + 1),
                        new BigDecimal("1150000.00"),
                        now.minusMinutes(3).plusMinutes(j),
                        Channel.SWIFT,
                        "Synthetic layering outflow",
                        account.getId(),
                        "SYN-SHELL-OUT-" + (j + 1)
                ));
            }
        }

        for (int start = 0; start < transactions.size(); start += 500) {
            int end = Math.min(transactions.size(), start + 500);
            transactionRepository.saveAll(transactions.subList(start, end));
        }
        log.info("Synthetic dataset generated: {} accounts, {} transactions",
                accounts.size(), transactions.size());
    }
}
