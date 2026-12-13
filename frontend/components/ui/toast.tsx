"use client";

import * as React from "react";
import * as ToastPrimitive from "@radix-ui/react-toast";
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export type ToastVariant = "default" | "success" | "warning" | "destructive";

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
  duration: number;
}

let messages: ToastMessage[] = [];
const listeners = new Set<() => void>();
let counter = 0;

function emit(): void {
  listeners.forEach((listener) => listener());
}

export function toast(input: {
  title: string;
  description?: string;
  variant?: ToastVariant;
  duration?: number;
}): string {
  const id = `toast-${Date.now()}-${counter++}`;
  messages = [
    ...messages,
    {
      id,
      title: input.title,
      description: input.description,
      variant: input.variant ?? "default",
      duration: input.duration ?? 5000
    }
  ];
  emit();
  return id;
}

export function dismissToast(id: string): void {
  messages = messages.filter((message) => message.id !== id);
  emit();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot(): ToastMessage[] {
  return messages;
}

const EMPTY: ToastMessage[] = [];

const VARIANT_ICON: Record<ToastVariant, React.ReactNode> = {
  default: <Info className="size-4 text-info" />,
  success: <CheckCircle2 className="size-4 text-success" />,
  warning: <AlertTriangle className="size-4 text-warning" />,
  destructive: <XCircle className="size-4 text-destructive" />
};

export function Toaster() {
  const toasts = React.useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);

  return (
    <ToastPrimitive.Provider swipeDirection="right">
      {toasts.map((message) => (
        <ToastPrimitive.Root
          key={message.id}
          duration={message.duration}
          onOpenChange={(open) => {
            if (!open) dismissToast(message.id);
          }}
          className={cn(
            "animate-toast-in pointer-events-auto flex w-full items-start gap-3 rounded-lg border border-border bg-card p-4 shadow-elevated",
            message.variant === "destructive" && "border-destructive/40",
            message.variant === "success" && "border-success/40",
            message.variant === "warning" && "border-warning/40"
          )}
        >
          <span className="mt-0.5 shrink-0">{VARIANT_ICON[message.variant]}</span>
          <div className="min-w-0 flex-1">
            <ToastPrimitive.Title className="text-sm font-semibold">{message.title}</ToastPrimitive.Title>
            {message.description && (
              <ToastPrimitive.Description className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                {message.description}
              </ToastPrimitive.Description>
            )}
          </div>
          <ToastPrimitive.Close
            className="rounded-sm p-0.5 text-muted-foreground opacity-70 transition-opacity hover:opacity-100"
            aria-label="Dismiss notification"
          >
            <X className="size-3.5" />
          </ToastPrimitive.Close>
        </ToastPrimitive.Root>
      ))}
      <ToastPrimitive.Viewport className="pointer-events-none fixed bottom-0 right-0 z-[100] flex max-h-screen w-full flex-col gap-2 p-4 sm:max-w-sm" />
    </ToastPrimitive.Provider>
  );
}
