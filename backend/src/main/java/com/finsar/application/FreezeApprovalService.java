package com.finsar.application;

import com.finsar.api.dto.FreezeDtos.CreateFreezeRequest;
import com.finsar.api.dto.FreezeDtos.FreezeRequestDto;
import com.finsar.domain.Account;
import com.finsar.domain.enums.RiskStatus;
import com.finsar.domain.freeze.FreezeRequest;
import com.finsar.infrastructure.persistence.AccountRepository;
import com.finsar.infrastructure.persistence.FreezeRequestRepository;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class FreezeApprovalService {

    private final FreezeRequestRepository freezeRequestRepository;
    private final AccountRepository accountRepository;

    public FreezeApprovalService(FreezeRequestRepository freezeRequestRepository,
                                 AccountRepository accountRepository) {
        this.freezeRequestRepository = freezeRequestRepository;
        this.accountRepository = accountRepository;
    }

    @Transactional
    public FreezeRequestDto request(CreateFreezeRequest request, String requester) {
        Account account = accountRepository.findByAccountNumber(request.accountNumber())
                .orElseThrow(() -> new IllegalArgumentException("Account not found: " + request.accountNumber()));
        if (freezeRequestRepository.existsByAccountNumberAndStatus(account.getAccountNumber(), "PENDING")) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A freeze request is already pending for this account");
        }
        FreezeRequest saved = freezeRequestRepository.save(new FreezeRequest(
                account.getId(),
                account.getAccountNumber(),
                request.reason(),
                requester
        ));
        return toDto(saved);
    }

    @Transactional
    @CacheEvict(value = "kyc", allEntries = true)
    public FreezeRequestDto approve(Long requestId, String comment, String approver) {
        FreezeRequest request = pending(requestId, approver);
        Account account = accountRepository.findByAccountNumber(request.getAccountNumber())
                .orElseThrow(() -> new IllegalArgumentException("Account not found: " + request.getAccountNumber()));
        account.setRiskStatus(RiskStatus.FROZEN);
        accountRepository.save(account);
        request.decide("APPROVED", approver, comment);
        return toDto(freezeRequestRepository.save(request));
    }

    @Transactional
    public FreezeRequestDto reject(Long requestId, String comment, String approver) {
        FreezeRequest request = pending(requestId, approver);
        request.decide("REJECTED", approver, comment);
        return toDto(freezeRequestRepository.save(request));
    }

    @Transactional(readOnly = true)
    public List<FreezeRequestDto> list() {
        return freezeRequestRepository.findAllByOrderByRequestedAtDesc().stream().map(this::toDto).toList();
    }

    private FreezeRequest pending(Long requestId, String approver) {
        FreezeRequest request = freezeRequestRepository.findById(requestId)
                .orElseThrow(() -> new IllegalArgumentException("Freeze request not found: " + requestId));
        if (!"PENDING".equals(request.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Freeze request is already decided");
        }
        if (approver.equals(request.getRequestedBy())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Maker-checker violation: the approver cannot be the requester");
        }
        return request;
    }

    private FreezeRequestDto toDto(FreezeRequest request) {
        return new FreezeRequestDto(
                request.getId(),
                request.getAccountNumber(),
                request.getReason(),
                request.getRequestedBy(),
                request.getRequestedAt(),
                request.getStatus(),
                request.getDecidedBy(),
                request.getDecidedAt(),
                request.getDecisionComment()
        );
    }
}
