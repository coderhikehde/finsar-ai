"use client";

import * as React from "react";
import {
  CheckCircle2,
  ChevronDown,
  CircleDot,
  Loader2,
  Radio,
  RotateCcw,
  Square,
  Wrench
} from "lucide-react";
import { streamInvestigation } from "@/lib/api";
import type { AgentLog, InvestigationStep } from "@/types/aml";
import { formatDuration, formatTimeIst } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

type StreamState = "connecting" | "streaming" | "complete" | "error" | "idle";

const STATE_LABEL: Record<StreamState, string> = {
  connecting: "Connecting",
  streaming: "Streaming",
  complete: "Complete",
  error: "Stream error",
  idle: "Idle"
};

function prettyJson(value: string): string {
  try {
    return JSON.stringify(JSON.parse(value), null, 2);
  } catch {
    return value;
  }
}

export function InvestigationTrail({
  investigationId,
  fallbackLogs = []
}: {
  investigationId: string;
  fallbackLogs?: AgentLog[];
}) {
  const [steps, setSteps] = React.useState<InvestigationStep[]>([]);
  const [state, setState] = React.useState<StreamState>("idle");
  const [error, setError] = React.useState<string | null>(null);
  const abortRef = React.useRef<AbortController | null>(null);
  const runId = React.useRef(0);

  const start = React.useCallback(async () => {
    const currentRun = ++runId.current;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const guard = (apply: () => void) => {
      if (runId.current === currentRun) apply();
    };
    let sawComplete = false;
    setSteps([]);
    setError(null);
    setState("connecting");

    try {
      await streamInvestigation(
        investigationId,
        {
          onConnected: () => guard(() => setState("streaming")),
          onStep: (step) =>
            guard(() =>
              setSteps((current) =>
                [...current.filter((entry) => entry.stepNumber !== step.stepNumber), step].sort(
                  (a, b) => a.stepNumber - b.stepNumber
                )
              )
            ),
          onComplete: () => {
            sawComplete = true;
            guard(() => setState("complete"));
          },
          onError: (message) =>
            guard(() => {
              setError(message);
              setState("error");
            })
        },
        controller.signal
      );
      guard(() => setState((current) => (current === "error" ? current : "complete")));
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === "AbortError") {
        guard(() => setState("idle"));
        return;
      }
      // Spring's SSE response can be closed without a terminating chunk after
      // the final complete event; the stream is still logically complete.
      if (sawComplete) {
        guard(() => setState("complete"));
        return;
      }
      guard(() => {
        setError(caught instanceof Error ? caught.message : "The investigation stream failed.");
        setState("error");
      });
    }
  }, [investigationId]);

  React.useEffect(() => {
    void start();
    return () => abortRef.current?.abort();
  }, [start]);

  const streaming = state === "connecting" || state === "streaming";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge variant={state === "error" ? "danger" : state === "complete" ? "success" : "info"} className="gap-1">
            {streaming ? (
              <Loader2 className="size-3 animate-spin" aria-hidden="true" />
            ) : state === "complete" ? (
              <CheckCircle2 className="size-3" aria-hidden="true" />
            ) : (
              <Radio className="size-3" aria-hidden="true" />
            )}
            {STATE_LABEL[state]}
          </Badge>
          <span className="text-xs text-muted-foreground">
            SSE · <span className="font-mono">{investigationId.slice(0, 8)}…</span>
          </span>
        </div>
        <div className="flex items-center gap-2">
          {streaming && (
            <Button variant="outline" size="sm" onClick={() => abortRef.current?.abort()}>
              <Square className="size-3.5" />
              Stop
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => void start()} disabled={streaming}>
            <RotateCcw className="size-3.5" />
            Replay stream
          </Button>
        </div>
      </div>

      {state === "error" && (
        <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm">
          <p className="font-medium text-destructive">Live agent stream unavailable</p>
          <p className="mt-0.5 text-muted-foreground">{error}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            The investigation log returned with the SAR is shown below and remains authoritative.
          </p>
        </div>
      )}

      <div className="rounded-lg border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
          <p className="text-sm font-semibold">Agent execution trail</p>
          <span className="text-xs text-muted-foreground">{steps.length} steps</span>
        </div>

        {steps.length === 0 ? (
          streaming ? (
            <div className="space-y-3 p-4">
              {Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="flex gap-3">
                  <Skeleton className="size-6 shrink-0 rounded-full" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-3.5 w-40" />
                    <Skeleton className="h-3 w-full max-w-md" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">
              No live steps were received. The investigation log below contains the recorded output.
            </p>
          )
        ) : (
          <ol className="relative space-y-0 p-4">
            {steps.map((step, index) => (
              <li key={step.stepNumber} className="relative flex gap-3 pb-5 last:pb-0">
                {index < steps.length - 1 && (
                  <span className="absolute left-[11px] top-7 h-[calc(100%-1.5rem)] w-px bg-border" aria-hidden="true" />
                )}
                <span className="relative z-10 mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border border-border bg-card">
                  <CircleDot className="size-3 text-accent" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <p className="text-[13px] font-semibold">
                      <span className="text-muted-foreground">Step {step.stepNumber} ·</span> {step.toolName}
                    </p>
                    <Badge variant="muted" className="gap-1">
                      <Wrench className="size-3" aria-hidden="true" />
                      tool
                    </Badge>
                    <span className="text-[11px] text-muted-foreground tabular">
                      {formatDuration(step.latencyMs)}
                    </span>
                    <span className="text-[11px] text-muted-foreground">{formatTimeIst(step.timestamp)}</span>
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{step.resultSummary}</p>
                  <details className="group mt-1.5">
                    <summary className="flex w-fit cursor-pointer items-center gap-1 rounded text-xs font-medium text-primary hover:underline">
                      <ChevronDown className="size-3 transition-transform group-open:rotate-180" aria-hidden="true" />
                      Raw JSON
                    </summary>
                    <pre className="mt-2 max-h-64 overflow-auto rounded-md border border-border bg-muted/50 p-3 font-mono text-[11px] leading-relaxed scrollbar-thin">
{`arguments: ${prettyJson(step.argumentsJson)}
resultHash: ${step.resultHash}
status: ${step.status}
estimatedTokens: ${step.estimatedTokens}`}
                    </pre>
                  </details>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>

      {fallbackLogs.length > 0 && (
        <details className="rounded-lg border border-border bg-card" open={steps.length === 0}>
          <summary className="cursor-pointer px-4 py-2.5 text-sm font-semibold">
            Investigation log returned with the SAR ({fallbackLogs.length})
          </summary>
          <ul className="space-y-2 border-t border-border px-4 py-3">
            {fallbackLogs.map((log, index) => (
              <li key={`${log.timestamp}-${log.tag}-${index}`} className="flex flex-wrap items-start gap-2 text-sm">
                <Badge variant="secondary" className="mt-0.5 shrink-0 font-mono text-[10px]">
                  {log.tag}
                </Badge>
                <span className="min-w-0 flex-1 text-muted-foreground">{log.message}</span>
                <span className="shrink-0 text-[11px] text-muted-foreground tabular">{log.timestamp}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
