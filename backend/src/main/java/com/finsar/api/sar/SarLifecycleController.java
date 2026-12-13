package com.finsar.api.sar;

import com.finsar.api.dto.SarLifecycleDtos.SarActionRequest;
import com.finsar.api.dto.SarLifecycleDtos.SarLifecycleDto;
import com.finsar.application.SarLifecycleService;
import com.finsar.domain.sar.SarAction;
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

@RestController
@RequestMapping("/api/v1/sars")
@PreAuthorize("isAuthenticated()")
@Tag(name = "SAR Lifecycle")
public class SarLifecycleController {

    private final SarLifecycleService lifecycleService;

    public SarLifecycleController(SarLifecycleService lifecycleService) {
        this.lifecycleService = lifecycleService;
    }

    @GetMapping("/{id}/timeline")
    public SarLifecycleDto timeline(@PathVariable Long id) {
        return lifecycleService.lifecycle(id);
    }

    @PostMapping("/{id}/submit")
    @PreAuthorize("hasAnyRole('ANALYST','SENIOR_ANALYST','COMPLIANCE_OFFICER','ADMIN')")
    public SarLifecycleDto submit(@PathVariable Long id,
                                  @RequestBody(required = false) @Valid SarActionRequest request,
                                  Authentication authentication) {
        return transition(id, SarAction.SUBMIT, request, authentication);
    }

    @PostMapping("/{id}/escalate")
    @PreAuthorize("hasAnyRole('SENIOR_ANALYST','COMPLIANCE_OFFICER','ADMIN')")
    public SarLifecycleDto escalate(@PathVariable Long id,
                                   @RequestBody(required = false) @Valid SarActionRequest request,
                                   Authentication authentication) {
        return transition(id, SarAction.ESCALATE, request, authentication);
    }

    @PostMapping("/{id}/approve")
    @PreAuthorize("hasAnyRole('COMPLIANCE_OFFICER','ADMIN')")
    public SarLifecycleDto approve(@PathVariable Long id,
                                    @RequestBody(required = false) @Valid SarActionRequest request,
                                    Authentication authentication) {
        return transition(id, SarAction.APPROVE, request, authentication);
    }

    @PostMapping("/{id}/reject")
    @PreAuthorize("hasAnyRole('COMPLIANCE_OFFICER','ADMIN')")
    public SarLifecycleDto reject(@PathVariable Long id,
                                  @RequestBody(required = false) @Valid SarActionRequest request,
                                  Authentication authentication) {
        return transition(id, SarAction.REJECT, request, authentication);
    }

    @PostMapping("/{id}/file")
    @PreAuthorize("hasAnyRole('COMPLIANCE_OFFICER','ADMIN')")
    public SarLifecycleDto file(@PathVariable Long id,
                                @RequestBody(required = false) @Valid SarActionRequest request,
                                Authentication authentication) {
        return transition(id, SarAction.FILE, request, authentication);
    }

    private SarLifecycleDto transition(Long id, SarAction action, SarActionRequest request,
                                       Authentication authentication) {
        return lifecycleService.transition(
                id,
                action,
                request == null ? null : request.comment(),
                authentication.getName()
        );
    }
}
