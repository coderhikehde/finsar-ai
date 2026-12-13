"use client";

import * as React from "react";
import Link from "next/link";
import { BookOpenCheck, Landmark, Scale, Search, Sparkles } from "lucide-react";
import { useCaseJournal, useRegulations } from "@/lib/queries";
import { typologyLabel } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";

interface RegulationEntry {
  key: string;
  source: string;
  section: string;
  title: string;
  text: string;
  similarity: number;
  caseId: string;
  caseRef: string;
  typology: string;
}

export default function RegulationsPage() {
  const cases = useCaseJournal();
  const regulationsQuery = useRegulations();
  const [query, setQuery] = React.useState("");

  const entries = React.useMemo<RegulationEntry[]>(() => {
    const map = new Map<string, RegulationEntry>();
    for (const entry of cases) {
      for (const clause of entry.result.matchedRegulations) {
        const key = `${clause.source}-${clause.section}`;
        const existing = map.get(key);
        if (!existing || existing.similarity < clause.similarity) {
          map.set(key, {
            key,
            source: clause.source,
            section: clause.section,
            title: clause.title,
            text: clause.text,
            similarity: clause.similarity,
            caseId: entry.caseId,
            caseRef: entry.result.sarReport.referenceNumber,
            typology: entry.result.sarReport.typology
          });
        }
      }
    }
    return [...map.values()].sort((a, b) => b.similarity - a.similarity);
  }, [cases]);

  const filtered = entries.filter((entry) =>
    `${entry.source} ${entry.section} ${entry.title} ${entry.text}`.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Regulatory"
        title="Regulations"
        description="RBI master directions, PMLA obligations and FATF recommendations retrieved during your investigations."
        actions={
          <Button asChild>
            <Link href="/accounts">
              <Sparkles className="size-4" />
              Run a retrieval
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-start justify-between gap-2 border-b border-border">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Scale className="size-4 text-accent" aria-hidden="true" />
                Retrieved clauses
              </CardTitle>
              <CardDescription>
                Unique clauses encountered across saved cases, ranked by best similarity.
              </CardDescription>
            </div>
            <Badge variant="muted">{filtered.length}</Badge>
          </CardHeader>
          <CardContent className="space-y-3 pt-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search source, section or text…"
                className="pl-8"
                aria-label="Search retrieved regulations"
              />
            </div>

            {filtered.length === 0 ? (
              entries.length === 0 ? (
                <EmptyState
                  icon={BookOpenCheck}
                  title="No clauses retrieved yet"
                  description="Regulatory retrieval happens during an investigation. Run one from an account to build a cited corpus here."
                  action={
                    <Button variant="outline" asChild>
                      <Link href="/accounts">Go to accounts</Link>
                    </Button>
                  }
                />
              ) : (
                <p className="py-8 text-center text-sm text-muted-foreground">No clauses match “{query}”.</p>
              )
            ) : (
              <ul className="space-y-2">
                {filtered.map((entry) => (
                  <li key={entry.key} className="rounded-lg border border-border p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="secondary">{entry.source}</Badge>
                        <span className="text-xs font-semibold">{entry.section}</span>
                      </div>
                      <Badge variant="muted" className="tabular">
                        {(entry.similarity * 100).toFixed(0)}% match
                      </Badge>
                    </div>
                    <p className="mt-1 text-sm font-medium">{entry.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{entry.text}</p>
                    <p className="mt-2 text-[11px] text-muted-foreground">
                      {typologyLabel(entry.typology)} ·{" "}
                      <Link href={`/cases/${encodeURIComponent(entry.caseId)}`} className="text-primary hover:underline">
                        {entry.caseRef}
                      </Link>
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader className="border-b border-border">
              <CardTitle className="flex items-center gap-2">
                <Landmark className="size-4 text-accent" aria-hidden="true" />
                Corpus
              </CardTitle>
              <CardDescription>Sources indexed by the retrieval layer.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 pt-4 text-sm">
              <p className="text-xs leading-relaxed text-muted-foreground">
                The engine chunk-indexes regulatory text and retrieves clauses by hybrid similarity against the
                detected typology. Each SAR keeps the clauses that were actually used, with similarity scores.
              </p>
              {regulationsQuery.isLoading ? (
                <p className="text-xs text-muted-foreground">Loading indexed corpus…</p>
              ) : regulationsQuery.isError ? (
                <p className="text-xs text-destructive">Unable to load the regulatory corpus.</p>
              ) : (
                <ul className="space-y-1.5 text-xs">
                  {(regulationsQuery.data ?? []).map((document) => (
                    <li
                      key={document.chunkId}
                      className="flex items-start justify-between gap-2 rounded-md bg-muted/50 px-2.5 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium">{document.source}</p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {document.section} · v{document.version}
                        </p>
                      </div>
                      <Badge variant="muted">indexed</Badge>
                    </li>
                  ))}
                </ul>
              )}
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                The corpus is served by the backend from PGVector. Retrieved clauses above are the ones actually cited
                during your saved investigations.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Interpreting a match</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs leading-relaxed text-muted-foreground">
              <p>
                Similarity measures textual closeness between the anomaly description and a regulatory chunk. It is a
                retrieval aid, not a legal conclusion.
              </p>
              <p>
                A compliance officer must review the cited clause before a SAR is approved or filed. The primary cited
                clause appears on each report.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
