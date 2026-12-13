package com.finsar.infrastructure.persistence;

import com.finsar.domain.investigation.InvestigationStep;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface InvestigationStepRepository extends JpaRepository<InvestigationStep, Long> {

    List<InvestigationStep> findByInvestigationIdOrderByStepNumberAsc(UUID investigationId);

    long countByInvestigationId(UUID investigationId);

    @Query("select coalesce(sum(s.estimatedTokens), 0) from InvestigationStep s where s.investigationId = :id")
    long sumEstimatedTokens(@Param("id") UUID investigationId);
}
