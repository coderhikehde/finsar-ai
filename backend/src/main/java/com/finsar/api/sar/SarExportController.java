package com.finsar.api.sar;

import com.finsar.application.SarExportService;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1/sars")
@PreAuthorize("isAuthenticated()")
@Tag(name = "SAR Export")
public class SarExportController {

    private final SarExportService exportService;

    public SarExportController(SarExportService exportService) {
        this.exportService = exportService;
    }

    @GetMapping("/{id}/export")
    public ResponseEntity<?> export(@PathVariable Long id,
                                    @RequestParam(defaultValue = "pdf") String format) {
        if ("json".equalsIgnoreCase(format)) {
            return ResponseEntity.ok()
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(exportService.exportJson(id));
        }
        if ("pdf".equalsIgnoreCase(format)) {
            return ResponseEntity.ok()
                    .contentType(MediaType.APPLICATION_PDF)
                    .header(HttpHeaders.CONTENT_DISPOSITION,
                            "attachment; filename=\"finsar-sar-" + id + ".pdf\"")
                    .body(exportService.exportPdf(id));
        }
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "format must be pdf or json");
    }
}
