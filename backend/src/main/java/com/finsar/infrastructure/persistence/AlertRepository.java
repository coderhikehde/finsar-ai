package com.finsar.infrastructure.persistence;

import com.finsar.domain.alert.AmlAlert;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;

public interface AlertRepository extends JpaRepository<AmlAlert, Long>, JpaSpecificationExecutor<AmlAlert> {
    boolean existsByAccountNumberAndRuleIdAndStatus(String accountNumber, String ruleId, String status);

    List<AmlAlert> findTop100ByOrderByCreatedAtDesc();
}
