package com.finsar.infrastructure.persistence;

import com.finsar.domain.SARReport;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;
import java.util.Optional;

public interface SARReportRepository extends JpaRepository<SARReport, Long>, JpaSpecificationExecutor<SARReport> {
    Optional<SARReport> findTopByAccountIdOrderByIdDesc(Long accountId);

    List<SARReport> findByAccountIdOrderByIdDesc(Long accountId);
}
