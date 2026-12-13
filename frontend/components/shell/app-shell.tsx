"use client";

import * as React from "react";
import { Menu, Search } from "lucide-react";
import { SidebarContent, MobileSidebar } from "@/components/shell/sidebar";
import { Breadcrumbs } from "@/components/shell/breadcrumbs";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { NotificationsMenu } from "@/components/shell/notifications-menu";
import { UserMenu } from "@/components/shell/user-menu";
import { CommandMenu } from "@/components/shell/command-menu";
import { SessionWarning } from "@/components/shell/session-warning";
import { useKeyboardShortcuts } from "@/components/shell/use-keyboard-shortcuts";
import { Button } from "@/components/ui/button";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [navOpen, setNavOpen] = React.useState(false);
  const openSearch = React.useCallback(() => setSearchOpen(true), []);
  useKeyboardShortcuts({ onSearch: openSearch });

  return (
    <div className="min-h-screen bg-background">
      <a
        href="#main-content"
        className="sr-only z-[60] rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 lg:block">
        <SidebarContent />
      </aside>

      <div className="flex min-h-screen flex-col lg:pl-60">
        <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
          <div className="flex h-14 items-center gap-2 px-3 sm:px-5">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setNavOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="size-4" />
            </Button>
            <Breadcrumbs className="hidden sm:flex" />

            <div className="ml-auto flex items-center gap-1">
              <button
                type="button"
                onClick={openSearch}
                className="hidden h-8 items-center gap-2 rounded-md border border-border bg-card px-2.5 text-xs text-muted-foreground transition-colors hover:bg-muted sm:flex md:w-56"
                aria-label="Open global search"
              >
                <Search className="size-3.5" aria-hidden="true" />
                <span className="flex-1 text-left">Search…</span>
                <kbd className="rounded border border-border px-1 py-px font-mono text-[9px]">/</kbd>
              </button>
              <Button variant="ghost" size="icon" className="sm:hidden" onClick={openSearch} aria-label="Search">
                <Search className="size-4" />
              </Button>
              <NotificationsMenu />
              <ThemeToggle />
              <div className="mx-1 h-5 w-px bg-border" aria-hidden="true" />
              <UserMenu />
            </div>
          </div>
        </header>

        <main id="main-content" className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>

        <footer className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 pb-6 text-[11px] text-muted-foreground sm:px-6 lg:px-8">
          <span>FinSAR AI · AML compliance console · FIU-IND reporting workflow</span>
          <span className="flex items-center gap-1.5">
            <kbd className="rounded border border-border px-1 font-mono">/</kbd> search
            <span aria-hidden="true">·</span>
            <kbd className="rounded border border-border px-1 font-mono">g a</kbd> alerts
            <span aria-hidden="true">·</span>
            <kbd className="rounded border border-border px-1 font-mono">g r</kbd> reports
          </span>
        </footer>
      </div>

      <MobileSidebar open={navOpen} onClose={() => setNavOpen(false)} />
      <CommandMenu open={searchOpen} onOpenChange={setSearchOpen} />
      <SessionWarning />
    </div>
  );
}
