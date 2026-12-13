package com.finsar.infrastructure.persistence;

import com.finsar.domain.sar.SarTransition;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SarTransitionRepository extends JpaRepository<SarTransition, Long> {
    List<SarTransition> findBySarReportIdOrderByCreatedAtAsc(Long sarReportId);
}
