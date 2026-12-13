"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

const GO_ROUTES: Record<string, string> = {
  d: "/dashboard",
  a: "/alerts",
  c: "/cases",
  u: "/accounts",
  t: "/transactions",
  n: "/network",
  r: "/reports",
  s: "/settings"
};

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return tag === "input" || tag === "textarea" || tag === "select" || target.isContentEditable;
}

export function useKeyboardShortcuts({ onSearch }: { onSearch: () => void }): void {
  const router = useRouter();

  React.useEffect(() => {
    let lastG = 0;
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        onSearch();
        return;
      }
      if (isTypingTarget(event.target)) return;
      if (event.key === "/") {
        event.preventDefault();
        onSearch();
        return;
      }
      if (event.key.toLowerCase() === "g") {
        lastG = Date.now();
        return;
      }
      if (Date.now() - lastG < 1200) {
        const href = GO_ROUTES[event.key.toLowerCase()];
        lastG = 0;
        if (href) {
          event.preventDefault();
          router.push(href);
        }
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onSearch, router]);
}
