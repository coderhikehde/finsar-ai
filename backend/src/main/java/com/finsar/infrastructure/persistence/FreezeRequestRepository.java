package com.finsar.infrastructure.persistence;

import com.finsar.domain.freeze.FreezeRequest;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface FreezeRequestRepository extends JpaRepository<FreezeRequest, Long> {
    boolean existsByAccountNumberAndStatus(String accountNumber, String status);

    List<FreezeRequest> findAllByOrderByRequestedAtDesc();
}
