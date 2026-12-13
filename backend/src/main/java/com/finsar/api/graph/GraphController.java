package com.finsar.api.graph;

import com.finsar.api.dto.GraphDtos.AccountGraphDto;
import com.finsar.api.dto.GraphDtos.ShortestPathDto;
import com.finsar.application.graph.GraphService;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/graph")
@PreAuthorize("isAuthenticated()")
@Tag(name = "Network Graph")
public class GraphController {

    private final GraphService graphService;

    public GraphController(GraphService graphService) {
        this.graphService = graphService;
    }

    @GetMapping("/account/{id}")
    public AccountGraphDto accountGraph(
            @PathVariable String id,
            @RequestParam(defaultValue = "3") int depth) {
        return graphService.accountGraph(id, depth);
    }

    @GetMapping("/path")
    public ShortestPathDto shortestPath(
            @RequestParam String source,
            @RequestParam String sink) {
        return graphService.shortestPath(source, sink);
    }
}
