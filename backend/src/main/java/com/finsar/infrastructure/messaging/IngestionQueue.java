package com.finsar.infrastructure.messaging;

import com.finsar.infrastructure.config.IngestionProperties;
import jakarta.annotation.PreDestroy;
import org.springframework.stereotype.Component;

import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;

@Component
public class IngestionQueue {

    private final ThreadPoolExecutor executor;

    public IngestionQueue(IngestionProperties properties) {
        this.executor = new ThreadPoolExecutor(
                properties.workers(),
                properties.workers(),
                60L,
                TimeUnit.SECONDS,
                new ArrayBlockingQueue<>(properties.queueCapacity()),
                Thread.ofVirtual().name("finsar-ingest-", 0).factory(),
                new ThreadPoolExecutor.AbortPolicy()
        );
        this.executor.allowCoreThreadTimeOut(true);
    }

    public void submit(Runnable task) {
        executor.execute(task);
    }

    public int queueDepth() {
        return executor.getQueue().size();
    }

    @PreDestroy
    void shutdown() {
        executor.shutdown();
    }
}
