"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, FolderKanban, Landmark, Search } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { NAV_SECTIONS } from "@/lib/navigation";
import { fetchAccounts } from "@/lib/api";
import { getCases, subscribeToCases } from "@/lib/journal";
import { useAuth } from "@/components/auth/auth-provider";
import { cn } from "@/lib/utils";

type CommandKind = "page" | "account" | "case";

interface CommandItem {
  id: string;
  kind: CommandKind;
  label: string;
  hint: string;
  href: string;
}

const EMPTY: never[] = [];

export function CommandMenu({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  const { hasRole } = useAuth();
  const [query, setQuery] = React.useState("");
  const [active, setActive] = React.useState(0);
  const listRef = React.useRef<HTMLUListElement>(null);

  const cases = React.useSyncExternalStore(subscribeToCases, getCases, () => EMPTY);
  const accountsQuery = useQuery({ queryKey: ["accounts"], queryFn: fetchAccounts, enabled: open });

  const items = React.useMemo<CommandItem[]>(() => {
    const pages: CommandItem[] = NAV_SECTIONS.flatMap((section) => section.items)
      .filter((item) => !item.roles || hasRole(...item.roles))
      .map((item) => ({
        id: `page:${item.href}`,
        kind: "page",
        label: item.label,
        hint: item.description,
        href: item.href
      }));
    const accounts: CommandItem[] = (accountsQuery.data?.accounts ?? []).map((account) => ({
      id: `account:${account.accountNumber}`,
      kind: "account",
      label: `${account.holderName} · #${account.accountNumber}`,
      hint: `${account.occupation} · ${account.riskStatus.replaceAll("_", " ")}`,
      href: `/accounts/${account.accountNumber}`
    }));
    const caseItems: CommandItem[] = cases.map((entry) => ({
      id: `case:${entry.caseId}`,
      kind: "case",
      label: entry.caseId,
      hint: `Account #${entry.result.accountNumber} · ${entry.result.sarReport.referenceNumber}`,
      href: `/cases/${encodeURIComponent(entry.caseId)}`
    }));
    const all = [...pages, ...accounts, ...caseItems];
    const needle = query.trim().toLowerCase();
    if (!needle) return all;
    return all.filter((item) => `${item.label} ${item.hint}`.toLowerCase().includes(needle));
  }, [accountsQuery.data, cases, hasRole, query]);

  React.useEffect(() => {
    if (open) {
      setQuery("");
      setActive(0);
    }
  }, [open]);

  React.useEffect(() => {
    setActive(0);
  }, [query]);

  React.useEffect(() => {
    const node = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    node?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const select = (item: CommandItem) => {
    onOpenChange(false);
    router.push(item.href);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((current) => Math.min(items.length - 1, current + 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((current) => Math.max(0, current - 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const item = items[active];
      if (item) select(item);
    }
  };

  const grouped = React.useMemo(() => {
    const groups: Array<{ title: string; items: CommandItem[] }> = [];
    const map = new Map<CommandKind, CommandItem[]>();
    for (const item of items) {
      const list = map.get(item.kind) ?? [];
      list.push(item);
      map.set(item.kind, list);
    }
    const titles: Record<CommandKind, string> = { page: "Pages", account: "Accounts", case: "Saved cases" };
    (["page", "account", "case"] as CommandKind[]).forEach((kind) => {
      const list = map.get(kind);
      if (list && list.length > 0) groups.push({ title: titles[kind], items: list });
    });
    return groups;
  }, [items]);

  let runningIndex = -1;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl gap-0 overflow-hidden p-0">
        <DialogTitle className="sr-only">Global search</DialogTitle>
        <div className="flex items-center gap-2 border-b border-border px-4">
          <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Search pages, accounts and saved cases…"
            aria-label="Search"
            className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          <kbd className="hidden shrink-0 rounded border border-border px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline">
            esc
          </kbd>
        </div>
        <ul ref={listRef} role="listbox" aria-label="Search results" className="max-h-[360px] overflow-y-auto p-2 scrollbar-thin">
          {grouped.length === 0 && (
            <li className="px-3 py-8 text-center text-sm text-muted-foreground">No matches for “{query}”.</li>
          )}
          {grouped.map((group) => (
            <li key={group.title}>
              <p className="px-2 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                {group.title}
              </p>
              <ul>
                {group.items.map((item) => {
                  runningIndex += 1;
                  const index = runningIndex;
                  const Icon = item.kind === "account" ? Landmark : item.kind === "case" ? FolderKanban : ArrowRight;
                  return (
                    <li key={item.id} data-index={index} role="option" aria-selected={index === active}>
                      <button
                        type="button"
                        onMouseEnter={() => setActive(index)}
                        onClick={() => select(item)}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left text-sm",
                          index === active ? "bg-muted text-foreground" : "text-muted-foreground"
                        )}
                      >
                        <Icon className="size-4 shrink-0" aria-hidden="true" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium text-foreground">{item.label}</span>
                          <span className="block truncate text-xs text-muted-foreground">{item.hint}</span>
                        </span>
                        <ArrowRight className="size-3.5 shrink-0 opacity-40" aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ul>
        <div className="flex items-center justify-between border-t border-border bg-muted/40 px-4 py-2 text-[11px] text-muted-foreground">
          <span>Navigate with ↑ ↓, open with ↵</span>
          <span className="tabular">{items.length} results</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
