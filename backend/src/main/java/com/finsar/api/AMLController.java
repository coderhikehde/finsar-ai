package com.finsar.api;

import com.finsar.api.dto.AmlDtos.AccountFeedDto;
import com.finsar.api.dto.AmlDtos.InvestigationResultDto;
import com.finsar.api.dto.AmlDtos.SimulationResultDto;
import com.finsar.application.AccountService;
import com.finsar.application.InvestigationService;
import com.finsar.application.SimulationService;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/aml")
@PreAuthorize("isAuthenticated()")
@Tag(name = "AML Investigation")
public class AMLController {

    private final AccountService accountService;
    private final SimulationService simulationService;
    private final InvestigationService investigationService;

    public AMLController(AccountService accountService,
                         SimulationService simulationService,
                         InvestigationService investigationService) {
        this.accountService = accountService;
        this.simulationService = simulationService;
        this.investigationService = investigationService;
    }

    @GetMapping("/accounts")
    public AccountFeedDto accounts() {
        return accountService.getAccountFeed();
    }

    @PostMapping("/simulate/{scenario}")
    public SimulationResultDto simulate(@PathVariable String scenario) {
        return simulationService.simulate(scenario);
    }

    @PostMapping("/investigate/{accountNumber}")
    public InvestigationResultDto investigate(@PathVariable String accountNumber) {
        return investigationService.investigate(accountNumber);
    }
}
