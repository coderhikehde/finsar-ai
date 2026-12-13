package com.finsar.api.admin;

import com.finsar.api.dto.DemoDtos.DemoResetResponse;
import com.finsar.application.demo.DemoResetService;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/demo")
@Tag(name = "Demo Administration")
public class DemoAdminController {

    private final DemoResetService demoResetService;

    public DemoAdminController(DemoResetService demoResetService) {
        this.demoResetService = demoResetService;
    }

    @PostMapping("/reset")
    @PreAuthorize("hasRole('ADMIN')")
    public DemoResetResponse reset() {
        return demoResetService.reset();
    }
}
