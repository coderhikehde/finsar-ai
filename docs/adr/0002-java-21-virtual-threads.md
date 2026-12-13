# ADR 0002 - Java 21 virtual threads for request and ingestion work

- **Status:** Accepted
- **Date:** 2026-12-13

## Context

The workload is I/O-heavy: database access, optional LLM calls, SSE streams and ingestion. Platform threads are expensive under bursty concurrency.

## Decision

Use Java 21 and enable `spring.threads.virtual.enabled=true`. Transaction ingestion runs on a bounded queue with virtual-thread workers. SSE streaming also uses virtual threads.

## Consequences

- Cheap concurrency with familiar blocking code.
- Pinning risks remain around synchronized blocks and native calls; code should avoid long synchronized sections.
- A bounded queue is still required so virtual threads do not become an unbounded memory sink.
