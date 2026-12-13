package com.finsar.infrastructure.rag;

import com.finsar.infrastructure.config.RagProperties;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Date;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Repository
public class PgVectorRegulatoryStore {

    private final JdbcTemplate jdbcTemplate;
    private final RagProperties properties;

    public PgVectorRegulatoryStore(JdbcTemplate jdbcTemplate, RagProperties properties) {
        this.jdbcTemplate = jdbcTemplate;
        this.properties = properties;
    }

    @Transactional
    public void replaceAll(List<RegulatoryChunk> chunks, EmbeddingModel embeddingModel) {
        jdbcTemplate.update("DELETE FROM regulatory_chunks");
        List<Object[]> batch = new ArrayList<>(chunks.size());
        for (RegulatoryChunk chunk : chunks) {
            batch.add(new Object[]{
                    chunk.chunkId(),
                    chunk.source(),
                    chunk.clause(),
                    chunk.version(),
                    chunk.effectiveDate() == null ? null : Date.valueOf(chunk.effectiveDate()),
                    chunk.title(),
                    chunk.tags(),
                    chunk.content(),
                    toVector(embeddingModel.embed(RegulatoryEmbeddingText.forChunk(chunk)))
            });
        }
        jdbcTemplate.batchUpdate("""
                INSERT INTO regulatory_chunks
                    (chunk_id, source, clause, version, effective_date, title, tags, content, embedding)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, CAST(? AS vector))
                """, batch);
    }

    @Transactional(readOnly = true)
    public List<RegulatoryMatch> hybridSearch(float[] queryVector, String queryText, int topK) {
        String sql = """
                WITH ranked AS (
                    SELECT chunk_id, source, clause, version, effective_date, title, content,
                           GREATEST(0.0, 1 - (embedding <=> CAST(? AS vector))) AS vector_score,
                           ts_rank_cd(
                               to_tsvector('english', content || ' ' || title || ' ' || tags),
                               plainto_tsquery('english', ?)
                           ) AS keyword_rank
                      FROM regulatory_chunks
                )
                SELECT chunk_id, source, clause, version, effective_date, title, content,
                       vector_score, keyword_rank
                  FROM ranked
                 ORDER BY (? * vector_score + ? * LEAST(1.0, keyword_rank)) DESC, chunk_id
                 LIMIT ?
                """;

        return jdbcTemplate.query(
                sql,
                statement -> {
                    statement.setString(1, toVector(queryVector));
                    statement.setString(2, queryText);
                    statement.setDouble(3, properties.vectorWeight());
                    statement.setDouble(4, properties.keywordWeight());
                    statement.setInt(5, Math.max(1, topK));
                },
                (resultSet, rowNum) -> {
                    double vectorScore = resultSet.getDouble("vector_score");
                    double keywordScore = Math.min(1.0, resultSet.getDouble("keyword_rank"));
                    Date effectiveDate = resultSet.getDate("effective_date");
                    return new RegulatoryMatch(
                            resultSet.getString("chunk_id"),
                            resultSet.getString("source"),
                            resultSet.getString("clause"),
                            resultSet.getString("version"),
                            effectiveDate == null ? null : effectiveDate.toLocalDate(),
                            resultSet.getString("title"),
                            resultSet.getString("content"),
                            round(vectorScore),
                            round(keywordScore),
                            round(properties.vectorWeight() * vectorScore
                                    + properties.keywordWeight() * keywordScore)
                    );
                }
        );
    }

    @Transactional(readOnly = true)
    public int count() {
        Integer count = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM regulatory_chunks", Integer.class);
        return count == null ? 0 : count;
    }

    @Transactional(readOnly = true)
    public List<RegulatoryMatch> findAll() {
        return jdbcTemplate.query("""
                        SELECT chunk_id, source, clause, version, effective_date, title, content
                          FROM regulatory_chunks
                         ORDER BY source, clause, chunk_id
                        """,
                (resultSet, rowNum) -> {
                    Date effectiveDate = resultSet.getDate("effective_date");
                    return new RegulatoryMatch(
                            resultSet.getString("chunk_id"),
                            resultSet.getString("source"),
                            resultSet.getString("clause"),
                            resultSet.getString("version"),
                            effectiveDate == null ? null : effectiveDate.toLocalDate(),
                            resultSet.getString("title"),
                            resultSet.getString("content"),
                            1.0,
                            1.0,
                            1.0
                    );
                });
    }

    public String toVector(float[] vector) {
        StringBuilder builder = new StringBuilder(vector.length * 10).append('[');
        for (int i = 0; i < vector.length; i++) {
            if (i > 0) {
                builder.append(',');
            }
            builder.append(String.format(Locale.ROOT, "%.6f", vector[i]));
        }
        return builder.append(']').toString();
    }

    private double round(double value) {
        return Math.round(value * 10000.0) / 10000.0;
    }
}
