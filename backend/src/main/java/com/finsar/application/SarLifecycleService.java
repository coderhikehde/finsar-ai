package com.finsar.application;

import com.finsar.api.dto.SarLifecycleDtos.SarLifecycleDto;
import com.finsar.api.dto.SarLifecycleDtos.SarTransitionDto;
import com.finsar.domain.SARReport;
import com.finsar.domain.enums.SarStatus;
import com.finsar.domain.sar.SarAction;
import com.finsar.domain.sar.SarLifecycle;
import com.finsar.domain.sar.SarTransition;
import com.finsar.infrastructure.persistence.SARReportRepository;
import com.finsar.infrastructure.persistence.SarTransitionRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Arrays;
import java.util.List;

@Service
public class SarLifecycleService {

    private final SARReportRepository sarReportRepository;
    private final SarTransitionRepository transitionRepository;

    public SarLifecycleService(SARReportRepository sarReportRepository,
                               SarTransitionRepository transitionRepository) {
        this.sarReportRepository = sarReportRepository;
        this.transitionRepository = transitionRepository;
    }

    @Transactional
    public SarLifecycleDto transition(Long sarId, SarAction action, String comment, String actor) {
        SARReport sar = sarReportRepository.findById(sarId)
                .orElseThrow(() -> new IllegalArgumentException("SAR not found: " + sarId));
        SarStatus from = sar.getStatus();
        SarStatus to = action.targetStatus();

        if (!SarLifecycle.canTransition(from, to)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Invalid SAR transition: " + from + " -> " + to + " via " + action
            );
        }
        if (requiresMakerChecker(action) && actor.equals(sar.getCreatedBy())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Maker-checker violation: the approver cannot be the SAR author"
            );
        }
        if ((action == SarAction.REJECT || action == SarAction.ESCALATE)
                && (comment == null || comment.isBlank())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "A comment is required for " + action
            );
        }

        sar.setStatus(to);
        sarReportRepository.save(sar);
        transitionRepository.save(new SarTransition(sar.getId(), from, to, action, actor, comment));
        return lifecycle(sarId);
    }

    @Transactional(readOnly = true)
    public SarLifecycleDto lifecycle(Long sarId) {
        SARReport sar = sarReportRepository.findById(sarId)
                .orElseThrow(() -> new IllegalArgumentException("SAR not found: " + sarId));
        List<SarTransitionDto> timeline = transitionRepository
                .findBySarReportIdOrderByCreatedAtAsc(sarId)
                .stream()
                .map(this::toDto)
                .toList();
        List<String> allowedActions = Arrays.stream(SarAction.values())
                .filter(action -> SarLifecycle.canTransition(sar.getStatus(), action.targetStatus()))
                .map(Enum::name)
                .toList();
        return new SarLifecycleDto(
                sar.getId(),
                sar.getReferenceNumber(),
                sar.getStatus().name(),
                sar.getCreatedBy(),
                allowedActions,
                timeline
        );
    }

    private boolean requiresMakerChecker(SarAction action) {
        return action == SarAction.APPROVE || action == SarAction.REJECT || action == SarAction.FILE;
    }

    private SarTransitionDto toDto(SarTransition transition) {
        return new SarTransitionDto(
                transition.getId(),
                transition.getFromStatus().name(),
                transition.getToStatus().name(),
                transition.getAction().name(),
                transition.getActor(),
                transition.getComment(),
                transition.getCreatedAt()
        );
    }
}
