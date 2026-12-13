package com.finsar.infrastructure.rag;

import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Component
public class RegulationChunker {

    public List<RegulatoryChunk> chunk(RegulatoryDocument document, int maxChars) {
        int limit = Math.max(200, maxChars);
        List<String> segments = new ArrayList<>();
        for (String paragraph : document.content().split("\\n\\s*\\n")) {
            String trimmed = paragraph.trim();
            if (trimmed.isEmpty()) {
                continue;
            }
            if (trimmed.length() <= limit) {
                segments.add(trimmed);
            } else {
                for (String sentence : trimmed.split("(?<=[.!?])\\s+")) {
                    segments.add(sentence.trim());
                }
            }
        }

        List<String> chunks = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        for (String segment : segments) {
            if (current.length() == 0) {
                current.append(segment);
            } else if (current.length() + 2 + segment.length() <= limit) {
                current.append("\n\n").append(segment);
            } else {
                chunks.add(current.toString());
                current = new StringBuilder(segment);
            }
        }
        if (current.length() > 0) {
            chunks.add(current.toString());
        }

        List<RegulatoryChunk> result = new ArrayList<>(chunks.size());
        String prefix = slug(document.source()) + "-" + slug(document.clause());
        for (int i = 0; i < chunks.size(); i++) {
            String chunkId = prefix + "-" + i;
            if (chunkId.length() > 180) {
                chunkId = chunkId.substring(chunkId.length() - 180);
            }
            result.add(new RegulatoryChunk(
                    chunkId,
                    document.source(),
                    document.clause(),
                    document.version(),
                    document.effectiveDate(),
                    document.title(),
                    document.tags(),
                    chunks.get(i),
                    i
            ));
        }
        return result;
    }

    private String slug(String value) {
        return value.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("(^-|-$)", "");
    }
}
