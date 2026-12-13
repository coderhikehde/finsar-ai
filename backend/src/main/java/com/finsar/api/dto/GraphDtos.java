package com.finsar.api.dto;

import java.math.BigDecimal;
import java.util.List;

public final class GraphDtos {

    private GraphDtos() {
    }

    public record GraphNodeDto(
            String id,
            String label,
            String type,
            double riskScore,
            String riskLevel,
            int inDegree,
            int outDegree,
            boolean inMuleRing,
            boolean inCycle
    ) {
    }

    public record GraphEdgeDto(
            String source,
            String target,
            BigDecimal amount,
            int transactionCount
    ) {
    }

    public record AccountGraphDto(
            String rootAccount,
            int depth,
            List<GraphNodeDto> nodes,
            List<GraphEdgeDto> edges,
            List<List<String>> muleRings,
            List<String> fanInHubs,
            List<String> fanOutHubs,
            List<List<String>> cycles
    ) {
    }

    public record ShortestPathDto(
            String source,
            String sink,
            boolean found,
            List<String> path,
            int hops
    ) {
    }
}
