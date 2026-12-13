package com.finsar.api.query;

import com.finsar.api.dto.AmlDtos.AlertDto;
import com.finsar.api.dto.AmlDtos.PageDto;
import com.finsar.api.dto.AmlDtos.RegulationDocumentDto;
import com.finsar.api.dto.AmlDtos.SarListItemDto;
import com.finsar.api.dto.AmlDtos.TransactionDto;
import com.finsar.application.ComplianceQueryService;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1")
@PreAuthorize("isAuthenticated()")
@Tag(name = "Compliance Queries")
public class ComplianceQueryController {

    private final ComplianceQueryService queryService;

    public ComplianceQueryController(ComplianceQueryService queryService) {
        this.queryService = queryService;
    }

    @GetMapping("/alerts")
    public PageDto<AlertDto> alerts(
            @RequestParam(required = false) String severity,
            @RequestParam(required = false) String typology,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String accountNumber,
            @PageableDefault(size = 25, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return queryService.alerts(severity, typology, status, accountNumber, pageable);
    }

    @GetMapping("/sars")
    public PageDto<SarListItemDto> sars(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String typology,
            @RequestParam(required = false) String accountNumber,
            @PageableDefault(size = 25, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return queryService.sars(status, typology, accountNumber, pageable);
    }

    @GetMapping("/accounts/{accountNumber}/transactions")
    public PageDto<TransactionDto> accountTransactions(
            @PathVariable String accountNumber,
            @PageableDefault(size = 25, sort = "timestamp", direction = Sort.Direction.DESC) Pageable pageable) {
        return queryService.accountTransactions(accountNumber, pageable);
    }

    @GetMapping("/regulations")
    public List<RegulationDocumentDto> regulations() {
        return queryService.regulations();
    }
}
