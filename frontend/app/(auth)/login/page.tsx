import type { Metadata } from "next";
import { Suspense } from "react";
import { Clock3, ShieldCheck } from "lucide-react";
import { LoginForm } from "@/components/auth/login-form";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Sign in"
};

export default function LoginPage() {
  const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";
  return (
    <main className="grid min-h-screen lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <section className="relative hidden overflow-hidden bg-[hsl(216_62%_16%)] p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-70"
          style={{
            background:
              "radial-gradient(900px 500px at 15% 0%, rgba(20, 184, 166, 0.22), transparent 60%), radial-gradient(700px 420px at 85% 100%, rgba(59, 130, 246, 0.18), transparent 60%)"
          }}
        />
        <div className="relative">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl border border-white/15 bg-white/10">
              <ShieldCheck className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-lg font-semibold tracking-tight">FinSAR AI</p>
              <p className="text-xs text-white/60">AML Compliance Console</p>
            </div>
          </div>
        </div>

        <div className="relative max-w-md space-y-6">
          <h1 className="text-3xl font-semibold leading-tight tracking-tight">
            Investigate suspicious activity with evidence your regulator can follow.
          </h1>
          <p className="text-sm leading-relaxed text-white/70">
            Deterministic risk scoring, RBI/FATF regulatory retrieval, maker-checker SAR approval and a
            tamper-evident audit trail in one controlled workspace.
          </p>
          <ul className="space-y-3 text-sm text-white/80">
            {[
              "Structuring, layering and mule-ring detection over burst windows",
              "Cited regulatory clauses with retrievable evidence for every score",
              "Role-based approvals: analysts prepare, compliance officers file"
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-teal-300" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-white/45">
          <span>PMLA 2002</span>
          <span aria-hidden="true">·</span>
          <span>FIU-IND reporting</span>
          <span aria-hidden="true">·</span>
          <span>RBI master directions</span>
          <span aria-hidden="true">·</span>
          <span>FATF recommendations</span>
        </div>
      </section>

      <section className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md space-y-7">
          <div className="space-y-2">
            <div className="flex items-center gap-2 lg:hidden">
              <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <ShieldCheck className="size-4" aria-hidden="true" />
              </span>
              <span className="text-base font-semibold">FinSAR AI</span>
            </div>
            <h2 className="text-2xl font-semibold tracking-tight">Sign in to the compliance console</h2>
            <p className="text-sm text-muted-foreground">
              Use the credentials issued for your role. Approvals and filings are limited by role.
            </p>
          </div>

          <Suspense fallback={<Skeleton className="h-80 w-full" />}>
            <LoginForm />
          </Suspense>

          {demoMode && (
            <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2.5 text-xs text-muted-foreground">
              <Clock3 className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              <p>
                Free-tier hosting: the first load may take ~30 seconds while the service wakes. This
                environment uses synthetic data only.
              </p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
