package com.finsar.api.investigation;

import com.finsar.application.InvestigationStreamService;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/investigations")
@PreAuthorize("isAuthenticated()")
@Tag(name = "Investigation Stream")
public class InvestigationController {

    private final InvestigationStreamService streamService;

    public InvestigationController(InvestigationStreamService streamService) {
        this.streamService = streamService;
    }

    @GetMapping(value = "/{id}/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter stream(@PathVariable UUID id) {
        return streamService.stream(id);
    }
}
