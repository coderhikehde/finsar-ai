package com.finsar.application.graph;

import com.finsar.api.dto.GraphDtos.AccountGraphDto;
import com.finsar.api.dto.GraphDtos.ShortestPathDto;
import com.finsar.domain.Transaction;
import com.finsar.domain.enums.Channel;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class GraphAnalyzerTest {

    private final GraphAnalyzer analyzer = new GraphAnalyzer();
    private final LocalDateTime now = LocalDateTime.now();

    @Test
    void detectsCycleMuleRingAndFanHubs() {
        List<Transaction> transactions = List.of(
                txn("A", "B", "100"),
                txn("B", "C", "90"),
                txn("C", "A", "80"),
                txn("D", "A", "70"),
                txn("E", "A", "60"),
                txn("A", "F", "50"),
                txn("A", "G", "40"),
                txn("A", "H", "30")
        );

        AccountGraphDto graph = analyzer.analyze("A", 3, transactions);

        assertTrue(graph.fanInHubs().contains("A"));
        assertTrue(graph.fanOutHubs().contains("A"));
        assertTrue(graph.cycles().stream().anyMatch(cycle -> cycle.containsAll(List.of("A", "B", "C"))));
        assertTrue(graph.muleRings().stream().anyMatch(ring -> ring.containsAll(List.of("A", "B", "C"))));
        assertTrue(graph.nodes().stream().anyMatch(node -> node.id().equals("A") && node.inCycle()));
    }

    @Test
    void findsShortestDirectedPath() {
        List<Transaction> transactions = List.of(
                txn("A", "B", "100"),
                txn("B", "C", "90"),
                txn("C", "D", "80"),
                txn("A", "E", "70"),
                txn("E", "D", "60")
        );

        ShortestPathDto path = analyzer.shortestPath("A", "D", transactions);
        ShortestPathDto missing = analyzer.shortestPath("D", "A", transactions);

        assertTrue(path.found());
        assertEquals(List.of("A", "E", "D"), path.path());
        assertEquals(2, path.hops());
        assertFalse(missing.found());
    }

    @Test
    void respectsDepthBoundary() {
        List<Transaction> transactions = List.of(
                txn("A", "B", "100"),
                txn("B", "C", "90"),
                txn("C", "D", "80")
        );

        AccountGraphDto graph = analyzer.analyze("A", 1, transactions);
        List<String> nodeIds = graph.nodes().stream().map(node -> node.id()).toList();

        assertTrue(nodeIds.contains("A"));
        assertTrue(nodeIds.contains("B"));
        assertFalse(nodeIds.contains("C"));
        assertFalse(nodeIds.contains("D"));
    }

    private Transaction txn(String from, String to, String amount) {
        return new Transaction(
                from,
                to,
                new BigDecimal(amount).setScale(2),
                now,
                Channel.UPI,
                null
        );
    }
}
