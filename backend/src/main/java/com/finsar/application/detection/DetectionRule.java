package com.finsar.application.detection;

import com.finsar.domain.detection.Alert;

import java.util.List;

public interface DetectionRule {
    String ruleId();

    List<Alert> evaluate(AccountContext context);
}
