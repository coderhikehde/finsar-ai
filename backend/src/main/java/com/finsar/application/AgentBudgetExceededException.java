package com.finsar.application;

public class AgentBudgetExceededException extends RuntimeException {
    public AgentBudgetExceededException(String message) {
        super(message);
    }
}
