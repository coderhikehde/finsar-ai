package com.finsar.infrastructure.persistence;

import com.finsar.domain.investigation.InvestigationRun;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface InvestigationRunRepository extends JpaRepository<InvestigationRun, UUID> {
}
