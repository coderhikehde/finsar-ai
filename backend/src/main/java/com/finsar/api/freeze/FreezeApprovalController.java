package com.finsar.api.freeze;

import com.finsar.api.dto.FreezeDtos.CreateFreezeRequest;
import com.finsar.api.dto.FreezeDtos.FreezeDecisionRequest;
import com.finsar.api.dto.FreezeDtos.FreezeRequestDto;
import com.finsar.application.FreezeApprovalService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/freeze-requests")
@PreAuthorize("isAuthenticated()")
@Tag(name = "Freeze Approval")
public class FreezeApprovalController {

    private final FreezeApprovalService freezeApprovalService;

    public FreezeApprovalController(FreezeApprovalService freezeApprovalService) {
        this.freezeApprovalService = freezeApprovalService;
    }

    @GetMapping
    public List<FreezeRequestDto> list() {
        return freezeApprovalService.list();
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ANALYST','SENIOR_ANALYST','COMPLIANCE_OFFICER','ADMIN')")
    public FreezeRequestDto request(@Valid @RequestBody CreateFreezeRequest request,
                                    Authentication authentication) {
        return freezeApprovalService.request(request, authentication.getName());
    }

    @PostMapping("/{id}/approve")
    @PreAuthorize("hasAnyRole('COMPLIANCE_OFFICER','ADMIN')")
    public FreezeRequestDto approve(@PathVariable Long id,
                                    @RequestBody(required = false) @Valid FreezeDecisionRequest request,
                                    Authentication authentication) {
        return freezeApprovalService.approve(id, request == null ? null : request.comment(), authentication.getName());
    }

    @PostMapping("/{id}/reject")
    @PreAuthorize("hasAnyRole('COMPLIANCE_OFFICER','ADMIN')")
    public FreezeRequestDto reject(@PathVariable Long id,
                                   @RequestBody(required = false) @Valid FreezeDecisionRequest request,
                                   Authentication authentication) {
        return freezeApprovalService.reject(id, request == null ? null : request.comment(), authentication.getName());
    }
}
