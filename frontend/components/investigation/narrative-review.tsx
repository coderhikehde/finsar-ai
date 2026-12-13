"use client";

import * as React from "react";
import { Copy, Download, FileText, Highlighter, RotateCcw, Scale } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { diffWords } from "@/lib/diff";
import { splitSentences } from "@/lib/text";
import { formatInr, formatNumber, formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Evidence, RegulatoryClause, VelocityMetrics } from "@/types/aml";

type Mode = "edit" | "annotated" | "diff";

interface CitationRow {
  id: string;
  label: string;
  value: string;
  match: RegExp;
  clause?: RegulatoryClause;
}

interface NarrativeReviewProps {
  draft: string;
  evidence: Evidence;
  metrics: VelocityMetrics;
  regulations: RegulatoryClause[];
  readOnly?: boolean;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function NarrativeReview({ draft, evidence, metrics, regulations, readOnly }: NarrativeReviewProps) {
  const [value, setValue] = React.useState(draft);
  const [mode, setMode] = React.useState<Mode>("annotated");
  const [hoveredSentence, setHoveredSentence] = React.useState<number | null>(null);
  const [hoveredRow, setHoveredRow] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    setValue(draft);
  }, [draft]);

  const evidenceRows = React.useMemo<CitationRow[]>(
    () => [
      {
        id: "declared",
        label: "Declared monthly income",
        value: formatInr(evidence.declaredMonthlyIncome),
        match: /income|declared|salary|earning/i
      },
      {
        id: "inflow",
        label: "Actual inflow (window)",
        value: formatInr(evidence.actualInflow),
        match: /inflow|credit|received|deposit/i
      },
      {
        id: "outflow",
        label: "Actual outflow (window)",
        value: formatInr(evidence.actualOutflow),
        match: /outflow|debit|transferred|withdraw/i
      },
      {
        id: "multiple",
        label: "Income multiple",
        value: `${formatNumber(evidence.incomeMultiple, 2)}×`,
        match: /multiple|times|disproportion|mismatch/i
      },
      {
        id: "structured",
        label: "Structured credits",
        value: String(evidence.structuredTransactionCount),
        match: /structur|smurf|threshold|₹50|50,000|pan/i
      },
      {
        id: "retention",
        label: "Funds retained",
        value: formatPercent(evidence.retentionPercent),
        match: /retain|pass-through|layering|parked/i
      },
      {
        id: "velocity",
        label: "Time to outflow",
        value: `${formatNumber(evidence.retentionMinutes, 1)} min`,
        match: /minute|rapid|velocity|immediately|swift/i
      },
      {
        id: "counterparties",
        label: "Unique counterparties",
        value: String(metrics.uniqueCounterparties),
        match: /counterpart|beneficiar|sender|payee/i
      },
      {
        id: "crossBorder",
        label: "Cross-border transactions",
        value: String(metrics.crossBorderTransactions),
        match: /cross-border|swift|foreign|offshore|international/i
      },
      {
        id: "window",
        label: "Audited window",
        value: evidence.auditedWindow,
        match: /window|rolling|period|minutes/i
      }
    ],
    [evidence, metrics]
  );

  const regulationRows = React.useMemo<CitationRow[]>(
    () =>
      regulations.map((clause, index) => ({
        id: `reg-${index}`,
        label: `${clause.source} · ${clause.section}`,
        value: clause.title,
        match: new RegExp(`${escapeRegExp(clause.section)}|${escapeRegExp(clause.source.split(" ")[0])}`, "i"),
        clause
      })),
    [regulations]
  );

  const rows = React.useMemo(() => [...evidenceRows, ...regulationRows], [evidenceRows, regulationRows]);
  const sentences = React.useMemo(() => splitSentences(value), [value]);
  const diffTokens = React.useMemo(() => diffWords(draft, value), [draft, value]);
  const changed = draft !== value;

  const activeRowIds = React.useMemo(() => {
    if (hoveredRow) return [hoveredRow];
    if (hoveredSentence === null) return [];
    const sentence = sentences[hoveredSentence] ?? "";
    return rows.filter((row) => row.match.test(sentence)).map((row) => row.id);
  }, [hoveredRow, hoveredSentence, sentences, rows]);

  const activeSentenceIndexes = React.useMemo(() => {
    if (hoveredSentence !== null) return [hoveredSentence];
    if (!hoveredRow) return [];
    const row = rows.find((entry) => entry.id === hoveredRow);
    if (!row) return [];
    return sentences.map((sentence, index) => (row.match.test(sentence) ? index : -1)).filter((index) => index >= 0);
  }, [hoveredRow, hoveredSentence, rows, sentences]);

  const copyNarrative = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const downloadNarrative = () => {
    const blob = new Blob([value], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "finsar-narrative.txt";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <Card className="flex min-h-[480px] flex-col">
        <CardHeader className="flex-row items-start justify-between gap-2 border-b border-border">
          <div>
            <CardTitle className="flex items-center gap-2">
              <FileText className="size-4 text-accent" aria-hidden="true" />
              SAR narrative
            </CardTitle>
            <CardDescription>Editable analyst copy with AI-draft comparison.</CardDescription>
          </div>
          <Badge variant={changed ? "warning" : "muted"}>{changed ? "Edited" : "AI draft"}</Badge>
        </CardHeader>

        <div className="flex flex-wrap items-center gap-1 border-b border-border px-4 py-2">
          {(
            [
              { id: "annotated", label: "Annotated", icon: Highlighter },
              { id: "edit", label: "Edit", icon: FileText },
              { id: "diff", label: "Diff", icon: Copy }
            ] as Array<{ id: Mode; label: string; icon: typeof FileText }>
          ).map((tab) => (
            <Button
              key={tab.id}
              variant={mode === tab.id ? "secondary" : "ghost"}
              size="sm"
              aria-pressed={mode === tab.id}
              onClick={() => setMode(tab.id)}
            >
              <tab.icon className="size-3.5" />
              {tab.label}
            </Button>
          ))}
          <span className="ml-auto text-[11px] text-muted-foreground tabular">
            {value.trim().split(/\s+/).filter(Boolean).length} words
          </span>
        </div>

        <CardContent className="flex min-h-0 flex-1 flex-col gap-3 p-4">
          {mode === "edit" && (
            <textarea
              value={value}
              onChange={(event) => setValue(event.target.value)}
              readOnly={readOnly}
              aria-label="SAR narrative editor"
              className="min-h-[320px] flex-1 resize-y rounded-md border border-input bg-background p-3 text-sm leading-7 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          )}

          {mode === "annotated" && (
            <p className="min-h-[320px] flex-1 text-sm leading-7">
              {sentences.map((sentence, index) => {
                const highlighted = activeSentenceIndexes.includes(index);
                return (
                  <span
                    key={`${index}-${sentence.slice(0, 24)}`}
                    role="button"
                    tabIndex={0}
                    onMouseEnter={() => setHoveredSentence(index)}
                    onMouseLeave={() => setHoveredSentence(null)}
                    onFocus={() => setHoveredSentence(index)}
                    onBlur={() => setHoveredSentence(null)}
                    className={cn(
                      "cursor-default rounded-sm px-0.5 transition-colors",
                      highlighted ? "bg-warning/20 ring-1 ring-warning/40" : "hover:bg-muted"
                    )}
                  >
                    {sentence}{" "}
                  </span>
                );
              })}
            </p>
          )}

          {mode === "diff" && (
            <div className="min-h-[320px] flex-1 rounded-md border border-border bg-muted/30 p-3 text-sm leading-7">
              {changed ? (
                diffTokens.map((token, index) => (
                  <span
                    key={index}
                    className={cn(
                      token.type === "added" && "rounded-sm bg-success/15 text-success",
                      token.type === "removed" && "rounded-sm bg-destructive/10 text-destructive line-through decoration-destructive/50",
                      token.type === "same" && "text-foreground"
                    )}
                  >
                    {token.value}
                  </span>
                ))
              ) : (
                <p className="text-muted-foreground">No changes from the AI draft yet. Edit the narrative to see a diff.</p>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
            <Button variant="outline" size="sm" onClick={() => void copyNarrative()}>
              <Copy className="size-3.5" />
              {copied ? "Copied" : "Copy"}
            </Button>
            <Button variant="outline" size="sm" onClick={downloadNarrative}>
              <Download className="size-3.5" />
              Download
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setValue(draft)} disabled={!changed}>
              <RotateCcw className="size-3.5" />
              Reset to AI draft
            </Button>
            <p className="ml-auto text-[11px] text-muted-foreground">
              Narrative persistence is not exposed by the API; edits stay in this browser.
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <Card>
          <CardHeader className="border-b border-border">
            <CardTitle>Cited evidence</CardTitle>
            <CardDescription>Hover a row to highlight the sentences it supports.</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <ul className="divide-y divide-border">
              {evidenceRows.map((row) => {
                const active = activeRowIds.includes(row.id);
                return (
                  <li key={row.id}>
                    <button
                      type="button"
                      onMouseEnter={() => setHoveredRow(row.id)}
                      onMouseLeave={() => setHoveredRow(null)}
                      onFocus={() => setHoveredRow(row.id)}
                      onBlur={() => setHoveredRow(null)}
                      className={cn(
                        "flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors",
                        active ? "bg-warning/10" : "hover:bg-muted/50"
                      )}
                    >
                      <span className="min-w-0 text-xs text-muted-foreground">{row.label}</span>
                      <span className="shrink-0 text-[13px] font-medium tabular">{row.value}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <details className="border-t border-border px-4 py-2.5">
              <summary className="cursor-pointer text-xs font-medium text-primary">Audited SQL evidence</summary>
              <pre className="mt-2 max-h-48 overflow-auto rounded-md bg-muted/50 p-3 font-mono text-[11px] leading-relaxed scrollbar-thin">
                {evidence.sqlQuery}
              </pre>
            </details>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b border-border">
            <CardTitle className="flex items-center gap-2">
              <Scale className="size-4 text-accent" aria-hidden="true" />
              Regulatory citations
            </CardTitle>
            <CardDescription>Retrieved RBI / PMLA / FATF clauses for this case.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 p-4">
            {regulationRows.length === 0 && (
              <p className="text-sm text-muted-foreground">No regulatory clauses were returned for this case.</p>
            )}
            {regulationRows.map((row) => {
              const active = activeRowIds.includes(row.id);
              return (
                <div
                  key={row.id}
                  role="group"
                  tabIndex={0}
                  onMouseEnter={() => setHoveredRow(row.id)}
                  onMouseLeave={() => setHoveredRow(null)}
                  onFocus={() => setHoveredRow(row.id)}
                  onBlur={() => setHoveredRow(null)}
                  className={cn(
                    "rounded-md border p-3 transition-colors",
                    active ? "border-warning/50 bg-warning/10" : "border-border hover:bg-muted/40"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold">
                      {row.clause?.source} · {row.clause?.section}
                    </p>
                    {row.clause && (
                      <Badge variant="muted" className="shrink-0 tabular">
                        {(row.clause.similarity * 100).toFixed(0)}% match
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1 text-xs font-medium">{row.value}</p>
                  {row.clause && (
                    <p className="mt-1 line-clamp-3 text-[11px] leading-relaxed text-muted-foreground">{row.clause.text}</p>
                  )}
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
