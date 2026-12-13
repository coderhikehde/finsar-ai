package com.finsar.application.graph;

import com.finsar.api.dto.GraphDtos.AccountGraphDto;
import com.finsar.api.dto.GraphDtos.GraphEdgeDto;
import com.finsar.api.dto.GraphDtos.GraphNodeDto;
import com.finsar.api.dto.GraphDtos.ShortestPathDto;
import com.finsar.domain.Transaction;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.Deque;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Component
public class GraphAnalyzer {

    private static final int MAX_CYCLES = 30;
    private static final int MAX_RINGS = 10;

    public AccountGraphDto analyze(String rootAccount, int depth, List<Transaction> transactions) {
        Map<String, Map<String, EdgeAggregate>> outgoing = adjacency(transactions, true);
        Map<String, Map<String, EdgeAggregate>> incoming = adjacency(transactions, false);

        Map<String, Integer> depths = boundedNodes(rootAccount, depth, outgoing, incoming);
        Set<String> visible = depths.keySet();

        Map<String, Integer> inDegree = new HashMap<>();
        Map<String, Integer> outDegree = new HashMap<>();
        List<GraphEdgeDto> edges = new ArrayList<>();
        for (Map.Entry<String, Map<String, EdgeAggregate>> sourceEntry : outgoing.entrySet()) {
            if (!visible.contains(sourceEntry.getKey())) {
                continue;
            }
            for (Map.Entry<String, EdgeAggregate> targetEntry : sourceEntry.getValue().entrySet()) {
                String target = targetEntry.getKey();
                if (!visible.contains(target)) {
                    continue;
                }
                EdgeAggregate aggregate = targetEntry.getValue();
                outDegree.merge(sourceEntry.getKey(), 1, Integer::sum);
                inDegree.merge(target, 1, Integer::sum);
                edges.add(new GraphEdgeDto(sourceEntry.getKey(), target, aggregate.amount(), aggregate.count()));
            }
        }
        edges.sort(Comparator.comparing(GraphEdgeDto::source).thenComparing(GraphEdgeDto::target));

        List<List<String>> cycles = findCycles(visible, outgoing);
        List<List<String>> muleRings = stronglyConnectedComponents(visible, outgoing).stream()
                .filter(component -> component.size() >= 2)
                .sorted(Comparator.comparingInt((List<String> component) -> component.size()).reversed()
                        .thenComparing(component -> component.get(0)))
                .limit(MAX_RINGS)
                .toList();

        Set<String> cycleNodes = new HashSet<>();
        cycles.forEach(cycleNodes::addAll);
        Set<String> ringNodes = new HashSet<>();
        muleRings.forEach(ringNodes::addAll);

        List<String> fanInHubs = visible.stream()
                .filter(node -> inDegree.getOrDefault(node, 0) >= 3)
                .sorted()
                .toList();
        List<String> fanOutHubs = visible.stream()
                .filter(node -> outDegree.getOrDefault(node, 0) >= 3)
                .sorted()
                .toList();

        List<GraphNodeDto> nodes = visible.stream()
                .sorted()
                .map(node -> {
                    int in = inDegree.getOrDefault(node, 0);
                    int out = outDegree.getOrDefault(node, 0);
                    boolean inCycle = cycleNodes.contains(node);
                    boolean inRing = ringNodes.contains(node);
                    boolean hub = in >= 3 || out >= 3;
                    int risk = Math.min(100, 20
                            + Math.min(30, in * 6)
                            + Math.min(30, out * 6)
                            + (inCycle ? 20 : 0)
                            + (inRing ? 10 : 0)
                            + (hub ? 10 : 0));
                    String type = in == 0 && out > 0 ? "SOURCE"
                            : out == 0 && in > 0 ? "SINK"
                            : hub ? "HUB"
                            : "INTERMEDIARY";
                    return new GraphNodeDto(
                            node,
                            node,
                            type,
                            risk,
                            riskLevel(risk),
                            in,
                            out,
                            inRing,
                            inCycle
                    );
                })
                .toList();

        return new AccountGraphDto(rootAccount, depth, nodes, edges, muleRings, fanInHubs, fanOutHubs, cycles);
    }

    public ShortestPathDto shortestPath(String source, String sink, List<Transaction> transactions) {
        Map<String, Map<String, EdgeAggregate>> outgoing = adjacency(transactions, true);
        Map<String, String> parent = new HashMap<>();
        Set<String> seen = new HashSet<>();
        Deque<String> queue = new ArrayDeque<>();
        queue.add(source);
        seen.add(source);

        while (!queue.isEmpty()) {
            String current = queue.removeFirst();
            if (current.equals(sink)) {
                break;
            }
            for (String next : outgoing.getOrDefault(current, Map.of()).keySet()) {
                if (seen.add(next)) {
                    parent.put(next, current);
                    queue.addLast(next);
                }
            }
        }

        if (!seen.contains(sink)) {
            return new ShortestPathDto(source, sink, false, List.of(), 0);
        }

        List<String> path = new ArrayList<>();
        String cursor = sink;
        while (cursor != null) {
            path.add(cursor);
            if (cursor.equals(source)) {
                break;
            }
            cursor = parent.get(cursor);
        }
        Collections.reverse(path);
        return new ShortestPathDto(source, sink, true, path, path.size() - 1);
    }

    private Map<String, Integer> boundedNodes(String root, int depth,
                                              Map<String, Map<String, EdgeAggregate>> outgoing,
                                              Map<String, Map<String, EdgeAggregate>> incoming) {
        Map<String, Integer> depths = new LinkedHashMap<>();
        Deque<String> queue = new ArrayDeque<>();
        depths.put(root, 0);
        queue.add(root);

        while (!queue.isEmpty()) {
            String current = queue.removeFirst();
            int currentDepth = depths.get(current);
            if (currentDepth >= depth) {
                continue;
            }
            Set<String> neighbors = new LinkedHashSet<>();
            neighbors.addAll(outgoing.getOrDefault(current, Map.of()).keySet());
            neighbors.addAll(incoming.getOrDefault(current, Map.of()).keySet());
            for (String neighbor : neighbors) {
                if (!depths.containsKey(neighbor)) {
                    depths.put(neighbor, currentDepth + 1);
                    queue.addLast(neighbor);
                }
            }
        }
        return depths;
    }

    private Map<String, Map<String, EdgeAggregate>> adjacency(List<Transaction> transactions, boolean forward) {
        Map<String, Map<String, EdgeAggregate>> adjacency = new HashMap<>();
        for (Transaction transaction : transactions) {
            String source = forward ? transaction.getFromAccount() : transaction.getToAccount();
            String target = forward ? transaction.getToAccount() : transaction.getFromAccount();
            adjacency.computeIfAbsent(source, ignored -> new LinkedHashMap<>())
                    .merge(target,
                            new EdgeAggregate(transaction.getAmount(), 1),
                            EdgeAggregate::merge);
        }
        return adjacency;
    }

    private List<List<String>> findCycles(Set<String> nodes, Map<String, Map<String, EdgeAggregate>> outgoing) {
        List<String> ordered = nodes.stream().sorted().toList();
        List<List<String>> cycles = new ArrayList<>();
        Set<String> seen = new HashSet<>();
        for (String start : ordered) {
            List<String> path = new ArrayList<>();
            path.add(start);
            Set<String> onPath = new HashSet<>();
            onPath.add(start);
            walkCycles(start, start, path, onPath, outgoing, seen, cycles);
            if (cycles.size() >= MAX_CYCLES) {
                break;
            }
        }
        return cycles;
    }

    private void walkCycles(String start, String current, List<String> path, Set<String> onPath,
                            Map<String, Map<String, EdgeAggregate>> outgoing,
                            Set<String> seen, List<List<String>> cycles) {
        if (cycles.size() >= MAX_CYCLES) {
            return;
        }
        for (String next : outgoing.getOrDefault(current, Map.of()).keySet()) {
            if (next.equals(start) && path.size() >= 3) {
                String key = String.join("->", path);
                if (seen.add(key)) {
                    cycles.add(List.copyOf(path));
                }
            } else if (!onPath.contains(next)
                    && path.size() < 5
                    && next.compareTo(start) >= 0) {
                path.add(next);
                onPath.add(next);
                walkCycles(start, next, path, onPath, outgoing, seen, cycles);
                onPath.remove(next);
                path.remove(path.size() - 1);
            }
        }
    }

    private List<List<String>> stronglyConnectedComponents(
            Set<String> nodes,
            Map<String, Map<String, EdgeAggregate>> outgoing
    ) {
        List<String> ordered = nodes.stream().sorted().toList();
        Set<String> seen = new HashSet<>();
        List<String> finishOrder = new ArrayList<>();
        for (String node : ordered) {
            if (!seen.contains(node)) {
                finishOrder(node, outgoing, seen, finishOrder);
            }
        }

        Map<String, List<String>> reverse = new HashMap<>();
        for (Map.Entry<String, Map<String, EdgeAggregate>> entry : outgoing.entrySet()) {
            for (String target : entry.getValue().keySet()) {
                reverse.computeIfAbsent(target, ignored -> new ArrayList<>()).add(entry.getKey());
            }
        }

        seen.clear();
        List<List<String>> components = new ArrayList<>();
        for (int i = finishOrder.size() - 1; i >= 0; i--) {
            String node = finishOrder.get(i);
            if (seen.contains(node)) {
                continue;
            }
            List<String> component = new ArrayList<>();
            collectComponent(node, reverse, seen, component);
            component.sort(String::compareTo);
            components.add(component);
        }
        return components;
    }

    private void finishOrder(String node, Map<String, Map<String, EdgeAggregate>> outgoing,
                             Set<String> seen, List<String> finishOrder) {
        seen.add(node);
        for (String next : outgoing.getOrDefault(node, Map.of()).keySet()) {
            if (!seen.contains(next)) {
                finishOrder(next, outgoing, seen, finishOrder);
            }
        }
        finishOrder.add(node);
    }

    private void collectComponent(String node, Map<String, List<String>> reverse,
                                  Set<String> seen, List<String> component) {
        seen.add(node);
        component.add(node);
        for (String next : reverse.getOrDefault(node, List.of())) {
            if (!seen.contains(next)) {
                collectComponent(next, reverse, seen, component);
            }
        }
    }

    private String riskLevel(int risk) {
        if (risk >= 80) {
            return "CRITICAL";
        }
        if (risk >= 60) {
            return "HIGH";
        }
        if (risk >= 40) {
            return "MEDIUM";
        }
        return "LOW";
    }

    private record EdgeAggregate(BigDecimal amount, int count) {
        EdgeAggregate merge(EdgeAggregate other) {
            return new EdgeAggregate(amount.add(other.amount), count + other.count);
        }
    }
}
