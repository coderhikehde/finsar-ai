"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck, X } from "lucide-react";
import { NAV_SECTIONS, ROLE_LABELS } from "@/lib/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { user, hasRole } = useAuth();

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex items-center gap-3 px-5 pb-5 pt-6">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/10 ring-1 ring-inset ring-white/15">
          <ShieldCheck className="size-5 text-teal-300" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold tracking-tight text-white">FinSAR AI</p>
          <p className="truncate text-[11px] text-sidebar-muted">Compliance Console</p>
        </div>
      </div>

      <nav aria-label="Primary" className="flex-1 space-y-5 overflow-y-auto px-3 pb-4 scrollbar-thin">
        {NAV_SECTIONS.map((section) => {
          const items = section.items.filter((item) => !item.roles || hasRole(...item.roles));
          if (items.length === 0) return null;
          return (
            <div key={section.title}>
              <p className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-sidebar-muted/80">
                {section.title}
              </p>
              <ul className="space-y-0.5">
                {items.map((item) => {
                  const active = isActive(pathname, item.href);
                  const Icon = item.icon;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={onNavigate}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "group flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors",
                          active
                            ? "bg-sidebar-active text-white shadow-sm ring-1 ring-inset ring-white/10"
                            : "text-sidebar-foreground/80 hover:bg-white/[0.06] hover:text-white"
                        )}
                      >
                        <Icon
                          className={cn("size-4 shrink-0", active ? "text-teal-300" : "text-sidebar-muted group-hover:text-white/80")}
                          aria-hidden="true"
                        />
                        <span className="flex-1 truncate">{item.label}</span>
                        {item.shortcut && (
                          <kbd className="hidden shrink-0 rounded border border-white/10 px-1 py-px font-mono text-[9px] text-sidebar-muted group-hover:text-white/60 lg:inline">
                            {item.shortcut}
                          </kbd>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-3">
        <div className="rounded-lg bg-white/[0.05] p-3">
          <p className="text-[11px] font-semibold text-white/90">Maker-checker enforced</p>
          <p className="mt-0.5 text-[10px] leading-relaxed text-sidebar-muted">
            SARs and account freezes require a second authorised approver.
          </p>
        </div>
        <div className="mt-3 flex items-center justify-between px-1 text-[10px] text-sidebar-muted">
          <span>v1.0 · FIU-IND</span>
          {user && <span className="truncate">{ROLE_LABELS[user.role]}</span>}
        </div>
      </div>
    </div>
  );
}

export function MobileSidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <button
        type="button"
        aria-label="Close navigation"
        className="absolute inset-0 bg-foreground/50 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div className="relative h-full w-72 max-w-[85vw] shadow-elevated">
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="absolute right-2 top-3 z-10 text-white/70 hover:bg-white/10 hover:text-white"
          aria-label="Close navigation"
        >
          <X className="size-4" />
        </Button>
        <SidebarContent onNavigate={onClose} />
      </div>
    </div>
  );
}
