package com.finsar.application;

import com.finsar.api.dto.AmlDtos.InvestigationStepDto;
import com.finsar.api.dto.AmlDtos.InvestigationStreamCompleteDto;
import com.finsar.domain.investigation.InvestigationRun;
import com.finsar.domain.investigation.InvestigationStep;
import com.finsar.infrastructure.persistence.InvestigationRunRepository;
import com.finsar.infrastructure.persistence.InvestigationStepRepository;
import jakarta.annotation.PreDestroy;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@Service
public class InvestigationStreamService {

    private static final long EMITTER_TIMEOUT_MS = 120_000L;
    private static final int MAX_POLLS = 240;

    private final InvestigationRunRepository runRepository;
    private final InvestigationStepRepository stepRepository;
    private final ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor();

    public InvestigationStreamService(InvestigationRunRepository runRepository,
                                      InvestigationStepRepository stepRepository) {
        this.runRepository = runRepository;
        this.stepRepository = stepRepository;
    }

    public SseEmitter stream(UUID investigationId) {
        InvestigationRun initial = runRepository.findById(investigationId)
                .orElseThrow(() -> new IllegalArgumentException("Investigation not found: " + investigationId));
        SseEmitter emitter = new SseEmitter(EMITTER_TIMEOUT_MS);
        executor.submit(() -> streamSteps(initial, emitter));
        return emitter;
    }

    private void streamSteps(InvestigationRun initial, SseEmitter emitter) {
        int lastStep = 0;
        try {
            emitter.send(SseEmitter.event()
                    .name("connected")
                    .data(new InvestigationStreamCompleteDto(
                            initial.getId().toString(),
                            initial.getStatus(),
                            initial.getTypology(),
                            initial.getRiskScore(),
                            initial.getSarReportId()
                    )));

            for (int poll = 0; poll < MAX_POLLS; poll++) {
                List<InvestigationStep> steps = stepRepository
                        .findByInvestigationIdOrderByStepNumberAsc(initial.getId());
                for (InvestigationStep step : steps) {
                    if (step.getStepNumber() > lastStep) {
                        emitter.send(SseEmitter.event()
                                .name("step")
                                .id(String.valueOf(step.getStepNumber()))
                                .data(toDto(step)));
                        lastStep = step.getStepNumber();
                    }
                }

                InvestigationRun current = runRepository.findById(initial.getId()).orElse(initial);
                if (!"RUNNING".equals(current.getStatus())) {
                    emitter.send(SseEmitter.event()
                            .name("complete")
                            .data(new InvestigationStreamCompleteDto(
                                    current.getId().toString(),
                                    current.getStatus(),
                                    current.getTypology(),
                                    current.getRiskScore(),
                                    current.getSarReportId()
                            )));
                    emitter.complete();
                    return;
                }
                Thread.sleep(250L);
            }
            emitter.send(SseEmitter.event().name("error").data("Investigation stream timed out"));
            emitter.complete();
        } catch (IOException exception) {
            emitter.completeWithError(exception);
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            emitter.complete();
        } catch (Exception exception) {
            emitter.completeWithError(exception);
        }
    }

    private InvestigationStepDto toDto(InvestigationStep step) {
        return new InvestigationStepDto(
                step.getStepNumber(),
                step.getToolName(),
                step.getArgumentsJson(),
                step.getResultHash(),
                step.getResultSummary(),
                step.getEstimatedTokens(),
                step.getLatencyMs(),
                step.getStatus(),
                step.getCreatedAt()
        );
    }

    @PreDestroy
    void shutdown() {
        executor.shutdown();
    }
}
