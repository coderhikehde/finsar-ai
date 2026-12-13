# Screening

## Current state

The deterministic name-matching core is implemented in
`backend/src/main/java/com/finsar/application/screening/NameMatcher.java`.

It performs:

- lowercase and punctuation normalization,
- honorific removal (`Shri`, `Sri`, `Smt`, `Mr`, `Mrs`, `Ms`, `Dr`, `Prof`, `Md`),
- common Indian transliteration normalization (for example Mohammed/Muhammad,
  Lakshmi/Laxmi, Subramanian/Subramaniam),
- full-string Jaro-Winkler similarity,
- order-insensitive token-set matching with initials support,
- a blended score (`0.3 × Jaro-Winkler + 0.7 × token-set`) and an exact
  token-set floor for reordered names.

## Labeled evaluation

`NameMatcherTest` builds a deterministic labeled set of **100 name pairs**:
50 positives (reordered names, honorifics, initials and transliteration
variants) and 50 negatives (same surname with a different given name, plus
unrelated names).

Measured at the default threshold **0.85** on a **synthetic 100-pair set, optimistic**:

```text
SCREENING_EVAL pairs=100 precision=1.000 recall=1.000 f1=1.000 tp=50 fp=0 fn=0 tn=50
```

Additional tricky-pair assertions:

- `Mohammed Ali Khan` vs `Muhammad Ali Khan` → match
- `Shri Rajesh Kumar Sharma` vs `Sharma Rajesh Kumar` → match
- `M. Kumar` vs `Mohan Kumar` → match
- `Anita Sharma` vs `Anil Sharma` → no match at 0.85

These numbers are optimistic: the pairs are synthetic and generated from a
small name list. They validate the matcher's behavior, not real-world
sanctions-screening performance.

## Not yet implemented

The following parts of the screening feature are still pending and are not
claimed as complete:

- `watchlist_entries` and `screening_results` Flyway tables
- synthetic `sanctions_sample.csv` and `pep_sample.csv` corpora
- `ScreeningService`, threshold configuration and DOB/country boosts
- screening on account create/edit and the nightly job
- `SCREENING` alert creation
- Account 360 Screening tab and disposition actions
- watchlist administration/upload page

No real sanctions or PEP list was scraped or bundled. Any future list must be
synthetic or properly licensed.
