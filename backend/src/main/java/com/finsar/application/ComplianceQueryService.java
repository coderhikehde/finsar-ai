package com.finsar.application;

import com.finsar.api.dto.AmlDtos.AlertDto;
import com.finsar.api.dto.AmlDtos.PageDto;
import com.finsar.api.dto.AmlDtos.RegulationDocumentDto;
import com.finsar.api.dto.AmlDtos.SarListItemDto;
import com.finsar.api.dto.AmlDtos.TransactionDto;
import com.finsar.application.mapper.AmlMapper;
import com.finsar.domain.SARReport;
import com.finsar.domain.alert.AmlAlert;
import com.finsar.domain.detection.Severity;
import com.finsar.domain.enums.SarStatus;
import com.finsar.domain.enums.Typology;
import com.finsar.infrastructure.persistence.AccountRepository;
import com.finsar.infrastructure.persistence.AlertRepository;
import com.finsar.infrastructure.persistence.SARReportRepository;
import com.finsar.infrastructure.persistence.TransactionRepository;
import com.finsar.infrastructure.rag.PgVectorRegulatoryStore;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
public class ComplianceQueryService {

    private final AlertRepository alertRepository;
    private final SARReportRepository sarReportRepository;
    private final TransactionRepository transactionRepository;
    private final AccountRepository accountRepository;
    private final PgVectorRegulatoryStore regulatoryStore;

    public ComplianceQueryService(AlertRepository alertRepository,
                                  SARReportRepository sarReportRepository,
                                  TransactionRepository transactionRepository,
                                  AccountRepository accountRepository,
                                  PgVectorRegulatoryStore regulatoryStore) {
        this.alertRepository = alertRepository;
        this.sarReportRepository = sarReportRepository;
        this.transactionRepository = transactionRepository;
        this.accountRepository = accountRepository;
        this.regulatoryStore = regulatoryStore;
    }

    @Transactional(readOnly = true)
    public PageDto<AlertDto> alerts(String severity, String typology, String status,
                                    String accountNumber, Pageable pageable) {
        Specification<AmlAlert> specification = (root, query, builder) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (hasText(severity)) {
                predicates.add(builder.equal(root.get("severity"), parseSeverity(severity)));
            }
            if (hasText(typology)) {
                predicates.add(builder.equal(root.get("typology"), parseTypology(typology)));
            }
            if (hasText(status)) {
                predicates.add(builder.equal(root.get("status"), status.toUpperCase(Locale.ROOT)));
            }
            if (hasText(accountNumber)) {
                predicates.add(builder.equal(root.get("accountNumber"), accountNumber));
            }
            return predicates.isEmpty() ? builder.conjunction() : builder.and(predicates.toArray(Predicate[]::new));
        };
        return AmlMapper.page(alertRepository.findAll(specification, bounded(pageable)).map(AmlMapper::alert));
    }

    @Transactional(readOnly = true)
    public PageDto<SarListItemDto> sars(String status, String typology, String accountNumber, Pageable pageable) {
        Specification<SARReport> specification = (root, query, builder) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (hasText(status)) {
                predicates.add(builder.equal(root.get("status"), parseSarStatus(status)));
            }
            if (hasText(typology)) {
                predicates.add(builder.equal(root.get("typology"), parseTypology(typology)));
            }
            if (hasText(accountNumber)) {
                predicates.add(builder.equal(root.get("accountNumber"), accountNumber));
            }
            return predicates.isEmpty() ? builder.conjunction() : builder.and(predicates.toArray(Predicate[]::new));
        };
        return AmlMapper.page(sarReportRepository.findAll(specification, bounded(pageable)).map(AmlMapper::sarListItem));
    }

    @Transactional(readOnly = true)
    public PageDto<TransactionDto> accountTransactions(String accountNumber, Pageable pageable) {
        accountRepository.findByAccountNumber(accountNumber)
                .orElseThrow(() -> new IllegalArgumentException("Account not found: " + accountNumber));
        return AmlMapper.page(transactionRepository
                .findByFromAccountOrToAccount(accountNumber, accountNumber, bounded(pageable))
                .map(AmlMapper::transaction));
    }

    @Transactional(readOnly = true)
    public List<RegulationDocumentDto> regulations() {
        return regulatoryStore.findAll().stream()
                .map(match -> new RegulationDocumentDto(
                        match.chunkId(),
                        match.source(),
                        match.clause(),
                        match.version(),
                        match.effectiveDate(),
                        match.title(),
                        match.content()
                ))
                .toList();
    }

    private Pageable bounded(Pageable pageable) {
        return PageRequest.of(
                Math.max(0, pageable.getPageNumber()),
                Math.min(100, Math.max(1, pageable.getPageSize())),
                pageable.getSort()
        );
    }

    private Severity parseSeverity(String value) {
        try {
            return Severity.valueOf(value.toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException exception) {
            throw new IllegalArgumentException("Unknown severity: " + value);
        }
    }

    private Typology parseTypology(String value) {
        try {
            return Typology.valueOf(value.toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException exception) {
            throw new IllegalArgumentException("Unknown typology: " + value);
        }
    }

    private SarStatus parseSarStatus(String value) {
        try {
            return SarStatus.valueOf(value.toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException exception) {
            throw new IllegalArgumentException("Unknown SAR status: " + value);
        }
    }

    private boolean hasText(String value) {
        return value != null && !value.isBlank();
    }
}
