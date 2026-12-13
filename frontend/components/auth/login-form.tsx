"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Eye, EyeOff, Loader2, LockKeyhole, ShieldCheck, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/components/auth/auth-provider";
import { ApiClientError } from "@/lib/api";

const DEMO_USERS = [
  { username: "analyst", role: "Analyst" },
  { username: "senior", role: "Senior Analyst" },
  { username: "compliance", role: "Compliance Officer" },
  { username: "admin", role: "Administrator" }
];

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, status } = useAuth();
  const [username, setUsername] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const nextPath = searchParams.get("next");
  const expired = searchParams.get("expired") === "1";

  const destination = nextPath && nextPath.startsWith("/") ? nextPath : "/dashboard";

  React.useEffect(() => {
    if (status === "authenticated") {
      router.replace(destination);
    }
  }, [status, router, destination]);

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await login(username.trim(), password);
      router.replace(destination);
    } catch (caught) {
      setError(
        caught instanceof ApiClientError
          ? caught.status === 401
            ? "Invalid username or password."
            : caught.message
          : "Unable to sign in. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const demoPassword = process.env.NEXT_PUBLIC_DEMO_PASSWORD;

  const fillDemo = (demoUsername: string) => {
    setUsername(demoUsername);
    setError(null);
  };

  return (
    <form onSubmit={onSubmit} className="space-y-5" aria-describedby={error ? "login-error" : undefined}>
      {expired && (
        <div className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/10 px-3 py-2.5 text-sm text-warning">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>Your session expired. Sign in again to continue.</p>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="username">Username</Label>
        <div className="relative">
          <UserRound className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            id="username"
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            placeholder="e.g. compliance"
            className="h-10 pl-9"
            aria-invalid={Boolean(error)}
          />
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="password">Password</Label>
          <span className="text-xs text-muted-foreground">Issued by your bank administrator</span>
        </div>
        <div className="relative">
          <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter your password"
            className="h-10 pl-9 pr-10"
            aria-invalid={Boolean(error)}
          />
          <button
            type="button"
            onClick={() => setShowPassword((current) => !current)}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-muted-foreground hover:text-foreground"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </div>

      {error && (
        <p id="login-error" role="alert" className="flex items-start gap-2 text-sm text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}

      <Button type="submit" size="lg" className="h-10 w-full" disabled={submitting || !username || !password}>
        {submitting ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <ShieldCheck className="size-4" aria-hidden="true" />}
        {submitting ? "Verifying credentials…" : "Sign in securely"}
      </Button>

      <div className="rounded-lg border border-dashed border-border bg-muted/40 p-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Demo access</p>
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          {DEMO_USERS.map((demo) => (
            <button
              key={demo.username}
              type="button"
              onClick={() => fillDemo(demo.username)}
              className="rounded-md border border-border bg-card px-2 py-1.5 text-left text-xs transition-colors hover:border-primary/40 hover:bg-muted"
            >
              <span className="block font-semibold text-foreground">{demo.role}</span>
              <span className="text-muted-foreground">{demo.username}</span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          {demoPassword ? (
            <>
              Demo password:{" "}
              <code className="rounded bg-card px-1 py-0.5 font-mono text-[11px]">{demoPassword}</code>{" "}
              (local demo only).
            </>
          ) : (
            "Use the demo password configured by the backend administrator."
          )}
        </p>
      </div>

      <p className="text-center text-xs leading-relaxed text-muted-foreground">
        Access is restricted to authorised bank personnel. Sign-in attempts are rate limited and recorded in the audit trail.
      </p>
    </form>
  );
}
