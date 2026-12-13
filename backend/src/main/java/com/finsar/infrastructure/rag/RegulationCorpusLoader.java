package com.finsar.infrastructure.rag;

import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Component
public class RegulationCorpusLoader {

    private static final String CORPUS_PATTERN = "classpath*:regulations/*.md";

    public List<RegulatoryDocument> load() {
        try {
            Resource[] resources = new PathMatchingResourcePatternResolver().getResources(CORPUS_PATTERN);
            List<RegulatoryDocument> documents = new ArrayList<>();
            Arrays.stream(resources)
                    .sorted(Comparator.comparing(resource -> resource.getFilename() == null ? "" : resource.getFilename()))
                    .forEach(resource -> documents.add(parse(resource)));
            return documents;
        } catch (IOException exception) {
            throw new IllegalStateException("Unable to load the regulatory corpus", exception);
        }
    }

    private RegulatoryDocument parse(Resource resource) {
        try {
            String raw = new String(resource.getInputStream().readAllBytes(), StandardCharsets.UTF_8);
            String normalized = raw.replace("\r\n", "\n");
            Map<String, String> metadata = new LinkedHashMap<>();
            String content = normalized.trim();
            if (normalized.startsWith("---\n")) {
                int end = normalized.indexOf("\n---", 4);
                if (end < 0) {
                    throw new IllegalStateException("Unclosed front matter in " + resource.getFilename());
                }
                String frontMatter = normalized.substring(4, end);
                for (String line : frontMatter.split("\n")) {
                    int separator = line.indexOf(':');
                    if (separator > 0) {
                        metadata.put(
                                line.substring(0, separator).trim(),
                                line.substring(separator + 1).trim().replaceAll("^\"|\"$", "")
                        );
                    }
                }
                content = normalized.substring(end + 4).trim();
            }

            return new RegulatoryDocument(
                    required(metadata, "source"),
                    required(metadata, "clause"),
                    metadata.getOrDefault("version", "unversioned"),
                    metadata.containsKey("effectiveDate") ? LocalDate.parse(metadata.get("effectiveDate")) : null,
                    metadata.getOrDefault("title", "Untitled regulatory clause"),
                    metadata.getOrDefault("tags", ""),
                    content
            );
        } catch (IOException exception) {
            throw new IllegalStateException("Unable to read " + resource.getFilename(), exception);
        }
    }

    private String required(Map<String, String> metadata, String key) {
        String value = metadata.get(key);
        if (value == null || value.isBlank()) {
            throw new IllegalStateException("Regulatory document is missing required metadata: " + key);
        }
        return value;
    }
}
