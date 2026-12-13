package com.finsar.infrastructure.persistence;

import com.finsar.domain.Transaction;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface TransactionRepository extends JpaRepository<Transaction, Long> {
    List<Transaction> findTop60ByOrderByTimestampDesc();

    List<Transaction> findByFromAccountOrToAccountOrderByTimestampAsc(String fromAccount, String toAccount);

    Page<Transaction> findByFromAccountOrToAccount(String fromAccount, String toAccount, Pageable pageable);

    @Query("""
            select t from Transaction t
             where (t.fromAccount = :account or t.toAccount = :account)
               and t.timestamp >= :since
             order by t.timestamp asc
            """)
    List<Transaction> findBurstTransactions(@Param("account") String account,
                                            @Param("since") LocalDateTime since);
}
