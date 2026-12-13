"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Edge,
  type Node,
  type NodeProps,
  type NodeTypes
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowUpRight,
  Crosshair,
  GitBranch,
  Landmark,
  Network,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Waypoints
} from "lucide-react";
import { fetchAccountGraph } from "@/lib/api";
import { useAccounts } from "@/lib/queries";
import { formatInr, formatInrCompact } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AccountGraph } from "@/types/aml";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/error-state";
import { EmptyState } from "@/components/ui/empty-state";
import { RiskBadge } from "@/components/ui/risk-badge";

type AccountNodeData = {
  accountNumber: string;
  riskScore: number;
  riskLevel: string;
  inDegree: number;
  outDegree: number;
  inMuleRing: boolean;
  inCycle: boolean;
  isRoot: boolean;
  volume: number;
  isHub: boolean;
  highlightMule: boolean;
  highlightCycle: boolean;
};

type AccountNode = Node<AccountNodeData, "account">;

function riskColour(level: string): string {
  switch (level.toUpperCase()) {
    case "CRITICAL":
      return "hsl(var(--destructive))";
    case "HIGH":
      return "hsl(var(--warning))";
    case "MEDIUM":
      return "hsl(var(--info))";
    default:
      return "hsl(var(--success))";
  }
}

function AccountNodeCard({ data, selected }: NodeProps<AccountNode>) {
  const ring = (data.inMuleRing && data.highlightMule) || (data.inCycle && data.highlightCycle);
  return (
    <div
      className={cn(
        "flex h-full w-full flex-col justify-center gap-0.5 rounded-lg border bg-card px-3 py-1.5 shadow-card transition-shadow",
        selected ? "ring-2 ring-primary" : ring ? "border-dashed border-2" : "border-border"
      )}
      style={ring ? { borderColor: "hsl(var(--warning))" } : undefined}
    >
      <Handle type="target" position={Position.Left} className="!size-1.5 !border-card !bg-muted-foreground" />
      <div className="flex items-center justify-between gap-1.5">
        <span className="truncate text-[11px] font-semibold leading-tight">#{data.accountNumber}</span>
        {data.isRoot ? (
          <Badge variant="default" className="shrink-0 px-1 py-0 text-[9px]">
            Root
          </Badge>
        ) : (
          <span
            className="size-2 shrink-0 rounded-full"
            style={{ background: riskColour(data.riskLevel) }}
            aria-hidden="true"
          />
        )}
      </div>
      <div className="flex items-center gap-1 text-[9px] text-muted-foreground">
        <span className="capitalize">{data.riskLevel.toLowerCase()}</span>
        <span aria-hidden="true">·</span>
        <span>
          in {data.inDegree} / out {data.outDegree}
        </span>
        {data.isHub && (
          <>
            <span aria-hidden="true">·</span>
            <span className="text-warning">hub</span>
          </>
        )}
      </div>
      {(data.inMuleRing || data.inCycle) && (
        <div className="flex items-center gap-1 text-[8px] font-medium uppercase tracking-wide">
          {data.inMuleRing && <span className="text-warning">mule ring</span>}
          {data.inCycle && <span className="text-destructive">cycle</span>}
        </div>
      )}
      <Handle type="source" position={Position.Right} className="!size-1.5 !border-card !bg-muted-foreground" />
    </div>
  );
}

const NODE_TYPES = { account: AccountNodeCard } satisfies NodeTypes;

function layoutGraph(
  graph: AccountGraph,
  highlightMule: boolean,
  highlightCycle: boolean
): { nodes: AccountNode[]; edges: Edge[] } {
  const neighbours = new Map<string, Set<string>>();
  graph.nodes.forEach((node) => neighbours.set(node.id, new Set()));
  graph.edges.forEach((edge) => {
    neighbours.get(edge.source)?.add(edge.target);
    neighbours.get(edge.target)?.add(edge.source);
  });

  const levels = new Map<string, number>();
  const queue: string[] = [graph.rootAccount];
  levels.set(graph.rootAccount, 0);
  while (queue.length > 0) {
    const id = queue.shift();
    if (!id) continue;
    const level = levels.get(id) ?? 0;
    for (const next of neighbours.get(id) ?? []) {
      if (!levels.has(next)) {
        levels.set(next, level + 1);
        queue.push(next);
      }
    }
  }
  let maxLevel = 0;
  levels.forEach((level) => {
    maxLevel = Math.max(maxLevel, level);
  });
  graph.nodes.forEach((node) => {
    if (!levels.has(node.id)) {
      levels.set(node.id, maxLevel + 1);
    }
  });

  const volumes = new Map<string, number>();
  graph.nodes.forEach((node) => volumes.set(node.id, 0));
  graph.edges.forEach((edge) => {
    volumes.set(edge.source, (volumes.get(edge.source) ?? 0) + Number(edge.amount));
    volumes.set(edge.target, (volumes.get(edge.target) ?? 0) + Number(edge.amount));
  });

  const hubIds = new Set([...graph.fanInHubs, ...graph.fanOutHubs]);
  const byLevel = new Map<number, string[]>();
  levels.forEach((level, id) => {
    const list = byLevel.get(level) ?? [];
    list.push(id);
    byLevel.set(level, list);
  });

  const positions = new Map<string, { x: number; y: number }>();
  byLevel.forEach((ids, level) => {
    if (level === 0) {
      ids.forEach((id) => positions.set(id, { x: 0, y: 0 }));
      return;
    }
    const radius = Math.max(260 * level, (ids.length * 210) / (2 * Math.PI));
    ids.forEach((id, index) => {
      const angle = (index / ids.length) * Math.PI * 2 + level * 0.45;
      positions.set(id, { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius });
    });
  });

  const nodes: AccountNode[] = graph.nodes.map((node) => {
    const volume = volumes.get(node.id) ?? 0;
    const width = 160 + Math.min(60, Math.log10(volume + 10) * 9);
    const position = positions.get(node.id) ?? { x: 0, y: 0 };
    return {
      id: node.id,
      type: "account",
      position,
      style: { width, height: 62 },
      data: {
        accountNumber: node.id,
        riskScore: Math.round(node.riskScore),
        riskLevel: node.riskLevel,
        inDegree: node.inDegree,
        outDegree: node.outDegree,
        inMuleRing: node.inMuleRing,
        inCycle: node.inCycle,
        isRoot: node.id === graph.rootAccount,
        volume,
        isHub: hubIds.has(node.id),
        highlightMule,
        highlightCycle
      }
    };
  });

  const edges: Edge[] = graph.edges.map((edge, index) => {
    const inCycle = graph.cycles.some(
      (cycle) => cycle.includes(edge.source) && cycle.includes(edge.target)
    );
    return {
      id: `edge-${edge.source}-${edge.target}-${index}`,
      source: edge.source,
      target: edge.target,
      label: formatInrCompact(edge.amount),
      labelStyle: { fontSize: 10, fill: "hsl(var(--muted-foreground))" },
      labelBgStyle: { fill: "hsl(var(--card))", fillOpacity: 0.9 },
      labelBgPadding: [4, 2] as [number, number],
      style: {
        stroke: inCycle && highlightCycle ? "hsl(var(--destructive))" : "hsl(var(--border))",
        strokeWidth: Math.min(3, 1 + edge.transactionCount / 4)
      },
      markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14, color: "hsl(var(--muted-foreground))" },
      animated: inCycle && highlightCycle
    };
  });

  return { nodes, edges };
}

function NetworkCanvas({
  graph,
  highlightMule,
  highlightCycle,
  onSelect
}: {
  graph: AccountGraph;
  highlightMule: boolean;
  highlightCycle: boolean;
  onSelect: (id: string) => void;
}) {
  const { fitView } = useReactFlow();
  const layout = React.useMemo(
    () => layoutGraph(graph, highlightMule, highlightCycle),
    [graph, highlightMule, highlightCycle]
  );
  const [nodes, setNodes, onNodesChange] = useNodesState<AccountNode>(layout.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(layout.edges);

  React.useEffect(() => {
    setNodes(layout.nodes);
    setEdges(layout.edges);
    window.setTimeout(() => {
      void fitView({ padding: 0.18, duration: 300 });
    }, 50);
  }, [layout, setNodes, setEdges, fitView]);

  return (
    <ReactFlow<AccountNode, Edge>
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      nodeTypes={NODE_TYPES}
      onNodeClick={(_, node) => onSelect(node.id)}
      fitView
      minZoom={0.15}
      maxZoom={2}
      proOptions={{ hideAttribution: true }}
      className="bg-muted/20"
    >
      <Background gap={20} size={1} color="hsl(var(--border))" />
      <Controls showInteractive={false} />
    </ReactFlow>
  );
}

export function AccountNetwork({
  defaultAccount,
  height = "h-[560px]",
  compact = false
}: {
  defaultAccount?: string;
  height?: string;
  compact?: boolean;
}) {
  const accountsQuery = useAccounts();
  const accounts = React.useMemo(() => accountsQuery.data?.accounts ?? [], [accountsQuery.data]);
  const [account, setAccount] = React.useState(defaultAccount ?? "");
  const [depth, setDepth] = React.useState(3);
  const [selected, setSelected] = React.useState<string | null>(null);
  const [highlightMule, setHighlightMule] = React.useState(true);
  const [highlightCycle, setHighlightCycle] = React.useState(true);

  React.useEffect(() => {
    if (!account && accounts.length > 0) {
      setAccount(defaultAccount ?? accounts[0].accountNumber);
    }
  }, [account, accounts, defaultAccount]);

  const graphQuery = useQuery({
    queryKey: ["account-graph", account, depth],
    queryFn: () => fetchAccountGraph(account, depth),
    enabled: Boolean(account)
  });

  const graph = graphQuery.data;
  const selectedNode = graph?.nodes.find((node) => node.id === selected);
  const selectedAccount = accounts.find((entry) => entry.accountNumber === selected);
  const isHub = Boolean(selected && graph && [...graph.fanInHubs, ...graph.fanOutHubs].includes(selected));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-2">
        <div className="space-y-1">
          <label htmlFor="network-account" className="text-xs font-medium text-muted-foreground">
            Root account
          </label>
          <Select value={account} onValueChange={(value) => { setAccount(value); setSelected(null); }}>
            <SelectTrigger id="network-account" className="w-56">
              <SelectValue placeholder="Select account" />
            </SelectTrigger>
            <SelectContent>
              {accounts.map((entry) => (
                <SelectItem key={entry.accountNumber} value={entry.accountNumber}>
                  #{entry.accountNumber} · {entry.holderName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <label htmlFor="network-depth" className="text-xs font-medium text-muted-foreground">
            Depth
          </label>
          <Select value={String(depth)} onValueChange={(value) => setDepth(Number(value))}>
            <SelectTrigger id="network-depth" className="w-24">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[1, 2, 3, 4, 5].map((value) => (
                <SelectItem key={value} value={String(value)}>
                  {value} hop{value === 1 ? "" : "s"}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button variant="outline" onClick={() => void graphQuery.refetch()} disabled={!account || graphQuery.isFetching}>
          <RefreshCw className={cn("size-4", graphQuery.isFetching && "animate-spin")} />
          Refresh
        </Button>
        <div className="ml-auto flex flex-wrap items-center gap-2 text-xs">
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={highlightMule}
              onChange={(event) => setHighlightMule(event.target.checked)}
              className="size-3.5 accent-[hsl(var(--warning))]"
            />
            Mule rings
          </label>
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={highlightCycle}
              onChange={(event) => setHighlightCycle(event.target.checked)}
              className="size-3.5 accent-[hsl(var(--destructive))]"
            />
            Cycles
          </label>
        </div>
      </div>

      {graphQuery.isLoading ? (
        <Skeleton className={cn("w-full rounded-xl", height)} />
      ) : graphQuery.isError ? (
        <ErrorState
          message={graphQuery.error instanceof Error ? graphQuery.error.message : "Unable to load the account graph."}
          onRetry={() => void graphQuery.refetch()}
        />
      ) : !graph || graph.nodes.length === 0 ? (
        <EmptyState
          icon={Network}
          title="No graph data"
          description="This account has no connected transactions in the analysed window."
        />
      ) : (
        <div className={cn("grid gap-3", selected ? "lg:grid-cols-[minmax(0,1fr)_280px]" : "grid-cols-1")}>
          <div className={cn("overflow-hidden rounded-xl border border-border bg-card", height)}>
            <ReactFlowProvider>
              <NetworkCanvas
                graph={graph}
                highlightMule={highlightMule}
                highlightCycle={highlightCycle}
                onSelect={setSelected}
              />
            </ReactFlowProvider>
          </div>

          {selected && selectedNode && (
            <aside className="rounded-xl border border-border bg-card p-4" aria-label="Selected account details">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Account</p>
                  <p className="text-lg font-semibold">#{selectedNode.id}</p>
                  <p className="text-xs text-muted-foreground">{selectedAccount?.holderName ?? "Counterparty"}</p>
                </div>
                <Button variant="ghost" size="icon" onClick={() => setSelected(null)} aria-label="Clear selection">
                  <RotateCcw className="size-3.5" />
                </Button>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                <RiskBadge score={Math.round(selectedNode.riskScore)} />
                {selectedNode.inMuleRing && (
                  <Badge variant="warning" className="gap-1">
                    <GitBranch className="size-3" /> Mule ring
                  </Badge>
                )}
                {selectedNode.inCycle && (
                  <Badge variant="danger" className="gap-1">
                    <Waypoints className="size-3" /> Cycle
                  </Badge>
                )}
                {isHub && (
                  <Badge variant="info" className="gap-1">
                    <Crosshair className="size-3" /> Hub
                  </Badge>
                )}
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-md bg-muted/50 p-2">
                  <dt className="text-muted-foreground">Inbound degree</dt>
                  <dd className="text-base font-semibold tabular">{selectedNode.inDegree}</dd>
                </div>
                <div className="rounded-md bg-muted/50 p-2">
                  <dt className="text-muted-foreground">Outbound degree</dt>
                  <dd className="text-base font-semibold tabular">{selectedNode.outDegree}</dd>
                </div>
                <div className="col-span-2 rounded-md bg-muted/50 p-2">
                  <dt className="text-muted-foreground">Risk level</dt>
                  <dd className="font-medium capitalize">{selectedNode.riskLevel.toLowerCase()}</dd>
                </div>
              </dl>

              <div className="mt-4 flex flex-col gap-2">
                <Button asChild size="sm" variant="outline">
                  <Link href={`/accounts/${selectedNode.id}`}>
                    <Landmark className="size-3.5" />
                    Open Account 360
                  </Link>
                </Button>
                <Button size="sm" onClick={() => { setAccount(selectedNode.id); setSelected(null); }}>
                  <Crosshair className="size-3.5" />
                  Set as root
                </Button>
                {!compact && (
                  <Button asChild size="sm" variant="ghost">
                    <Link href={`/cases?account=${encodeURIComponent(selectedNode.id)}`}>
                      <ShieldAlert className="size-3.5" />
                      Investigate
                      <ArrowUpRight className="size-3" />
                    </Link>
                  </Button>
                )}
              </div>
            </aside>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-success" aria-hidden="true" /> Low
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-info" aria-hidden="true" /> Medium
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-warning" aria-hidden="true" /> High
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-destructive" aria-hidden="true" /> Critical
        </span>
        <span className="ml-auto">Node size scales with transacted volume · edges labelled with amount</span>
        {graph && (
          <span className="tabular">
            {graph.nodes.length} nodes · {graph.edges.length} edges · {graph.muleRings.length} mule rings
          </span>
        )}
      </div>

      {graph && graph.muleRings.length > 0 && (
        <details className="rounded-lg border border-border bg-card px-4 py-3 text-sm">
          <summary className="cursor-pointer font-medium">
            Mule rings detected ({graph.muleRings.length})
          </summary>
          <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
            {graph.muleRings.map((ring, index) => (
              <li key={index} className="font-mono">
                Ring {index + 1}: {ring.join(" → ")}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[11px] text-muted-foreground">
            Total exposure in these rings:{" "}
            {formatInr(
              graph.edges
                .filter((edge) => graph.muleRings.some((ring) => ring.includes(edge.source) && ring.includes(edge.target)))
                .reduce((sum, edge) => sum + Number(edge.amount), 0)
            )}
          </p>
        </details>
      )}
    </div>
  );
}
