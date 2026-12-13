package com.finsar.infrastructure.rag;

import com.finsar.infrastructure.config.RagProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
@Profile("!test")
public class RegulationIngestionService implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(RegulationIngestionService.class);

    private final RegulationCorpusLoader corpusLoader;
    private final RegulationChunker chunker;
    private final PgVectorRegulatoryStore store;
    private final EmbeddingModel embeddingModel;
    private final RagProperties properties;

    public RegulationIngestionService(RegulationCorpusLoader corpusLoader,
                                      RegulationChunker chunker,
                                      PgVectorRegulatoryStore store,
                                      EmbeddingModel embeddingModel,
                                      RagProperties properties) {
        this.corpusLoader = corpusLoader;
        this.chunker = chunker;
        this.store = store;
        this.embeddingModel = embeddingModel;
        this.properties = properties;
    }

    @Override
    public void run(ApplicationArguments args) {
        List<RegulatoryDocument> documents = corpusLoader.load();
        List<RegulatoryChunk> chunks = documents.stream()
                .flatMap(document -> chunker.chunk(document, properties.chunkSize()).stream())
                .toList();
        store.replaceAll(chunks, embeddingModel);
        log.info("Indexed {} regulatory chunks from {} source documents into PGVector",
                store.count(), documents.size());
    }
}
