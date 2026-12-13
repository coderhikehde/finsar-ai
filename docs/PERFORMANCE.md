# Performance

Only measured numbers are recorded here.

## Measured baseline (2026-12-13)

Environment: local macOS, Java 25 runtime, Spring Boot 3.3.5, PostgreSQL 16 in Docker, 11 seeded transactions plus demo investigations, 200 requests per test, 10 concurrent clients, ApacheBench (`ab`).

| Endpoint | Requests | Concurrency | Throughput | Mean latency | p95 | p99 | Failed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `GET /api/aml/accounts` | 200 | 10 | 339.89 req/s | 29.4 ms | 25 ms | 51 ms | 0 |
| `GET /api/v1/graph/account/10294?depth=3` | 200 | 10 | 441.55 req/s | 22.6 ms | 19 ms | 25 ms | 0 |

Notes:
- These are small-dataset baseline numbers, not a 1M-transaction claim.
- Authentication uses a real JWT issued by the running backend.
- Latency includes PostgreSQL queries and graph analysis.

## Measured 1M-transaction run (2026-12-13)

Environment: separate `finsar_perf` PostgreSQL database seeded with **1,000,000 transactions**, Java 25 runtime, 200 requests, 20 concurrent clients, ApacheBench.

| Endpoint | p95 | p99 | Throughput | Failed |
| --- | ---: | ---: | ---: | ---: |
| `GET /api/aml/accounts` | **92 ms** | 114 ms | 273.92 req/s | 0 |
| `GET /api/v1/accounts/10294/transactions?size=25` | **708 ms** | 784 ms | 39.03 req/s | 0 |

The account-feed query initially loaded all 1M rows into memory before limiting to 60; it was changed to a database-side `findTop60ByOrderByTimestampDesc()`. A missing `transactions(txn_timestamp DESC)` index was also added in `V12`. Before that index, the account feed measured **1,627 ms p95**; after it, **92 ms p95**.

The graph endpoint was not benchmarked at 1M because `GraphService` currently builds the graph from the full transaction table. That remains a scale TODO and is not claimed as production-ready at 1M.

## Load-test harness

A k6 scenario exists at `infra/k6/aml-load.js`. It covers the read path and investigation path with p95 thresholds.

```bash
k6 run infra/k6/aml-load.js
```

Run it against a staging database: the investigation scenario creates SAR rows.

## Still open

1. k6 has not been installed/run; the 1M numbers above were measured with ApacheBench.
2. `EXPLAIN (ANALYZE, BUFFERS)` captures for the burst-window, graph and SAR queries are not yet committed.
3. `GraphService` still loads the full transaction table for a depth-bounded account graph; it must be optimized and measured before any 1M graph claim.
4. The paginated account-transaction query measures 708 ms p95 at 1M and can be optimized further.

Only the numbers recorded in this document should be cited.
