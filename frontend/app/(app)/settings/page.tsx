"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Clock,
  Database,
  LogOut,
  Monitor,
  Moon,
  Palette,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sun,
  Trash2,
  UserCog,
  Users
} from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { useTheme } from "@/components/theme-provider";
import { createAdminUser, listAdminUsers, resetDemoData, setAdminUserEnabled } from "@/lib/api";
import { clearCases, getCases, readSavedViews } from "@/lib/journal";
import { formatDateTimeIst, formatMinutes } from "@/lib/format";
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from "@/lib/navigation";
import type { Role } from "@/types/aml";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/error-state";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";

const ROLES: Role[] = ["ANALYST", "SENIOR_ANALYST", "COMPLIANCE_OFFICER", "ADMIN"];

export default function SettingsPage() {
  const { user, hasRole, logout, refresh, expiresInSeconds } = useAuth();
  const { theme, setTheme } = useTheme();
  const queryClient = useQueryClient();
  const isAdmin = hasRole("ADMIN");
  const readOnly = Boolean(user?.readOnly);
  const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";
  const [clearOpen, setClearOpen] = React.useState(false);
  const [journalCount, setJournalCount] = React.useState(0);
  const [viewsCount, setViewsCount] = React.useState(0);
  const [newUser, setNewUser] = React.useState({
    username: "",
    displayName: "",
    password: "",
    role: "ANALYST" as Role
  });

  React.useEffect(() => {
    setJournalCount(getCases().length);
    setViewsCount(readSavedViews().length);
  }, []);

  const usersQuery = useQuery({
    queryKey: ["admin-users"],
    queryFn: listAdminUsers,
    enabled: isAdmin
  });

  const createMutation = useMutation({
    mutationFn: () => createAdminUser(newUser),
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      toast({ title: "User created", description: `${created.displayName} (@${created.username})`, variant: "success" });
      setNewUser({ username: "", displayName: "", password: "", role: "ANALYST" });
    },
    onError: (error) => {
      toast({
        title: "Could not create user",
        description: error instanceof Error ? error.message : "The request was rejected.",
        variant: "destructive"
      });
    }
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, enabled }: { id: number; enabled: boolean }) => setAdminUserEnabled(id, enabled),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      toast({
        title: updated.enabled ? "User enabled" : "User disabled",
        description: `@${updated.username}`,
        variant: updated.enabled ? "success" : "warning"
      });
    },
    onError: (error) => {
      toast({
        title: "Status update failed",
        description: error instanceof Error ? error.message : "The request was rejected.",
        variant: "destructive"
      });
    }
  });

  const resetMutation = useMutation({
    mutationFn: resetDemoData,
    onSuccess: (result) => {
      void queryClient.invalidateQueries();
      toast({ title: "Demo data reset", description: result.message, variant: "success" });
    },
    onError: (error) => {
      toast({
        title: "Demo reset failed",
        description: error instanceof Error ? error.message : "The request was rejected.",
        variant: "destructive"
      });
    }
  });

  const minutes = expiresInSeconds ? Math.floor(expiresInSeconds / 60) : 0;
  const seconds = expiresInSeconds ? expiresInSeconds % 60 : 0;

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PageHeader
        eyebrow="Workspace"
        title="Settings"
        description="Your profile, appearance, session controls, browser storage and administration."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="border-b border-border">
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-accent" aria-hidden="true" />
              Profile
            </CardTitle>
            <CardDescription>Identity issued by the bank administrator.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 pt-4 text-sm">
            <Row label="Display name" value={user?.displayName ?? "—"} />
            <Row label="Username" value={user ? `@${user.username}` : "—"} />
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">Role</span>
              <Badge variant="secondary">{user ? ROLE_LABELS[user.role] : "—"}</Badge>
            </div>
            {readOnly && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground">Access</span>
                <Badge variant="warning">Read-only demo</Badge>
              </div>
            )}
            <p className="rounded-md bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
              {user ? ROLE_DESCRIPTIONS[user.role] : ""}
            </p>
          </CardContent>
        </Card>

        <Card id="appearance">
          <CardHeader className="border-b border-border">
            <CardTitle className="flex items-center gap-2">
              <Palette className="size-4 text-accent" aria-hidden="true" />
              Appearance
            </CardTitle>
            <CardDescription>Light is the default; your choice is stored in this browser.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium">Dark theme</p>
                <p className="text-xs text-muted-foreground">Switch between the light banking theme and the dark console.</p>
              </div>
              <Switch
                checked={theme === "dark"}
                onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
                aria-label="Toggle dark theme"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "light", label: "Light", icon: Sun },
                { id: "dark", label: "Dark", icon: Moon },
                { id: "system", label: "System", icon: Monitor }
              ].map((option) => (
                <Button
                  key={option.id}
                  variant={theme === option.id ? "secondary" : "outline"}
                  size="sm"
                  onClick={() => {
                    if (option.id === "system") {
                      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
                      setTheme(prefersDark ? "dark" : "light");
                    } else {
                      setTheme(option.id as "light" | "dark");
                    }
                  }}
                >
                  <option.icon className="size-3.5" />
                  {option.label}
                </Button>
              ))}
            </div>
            <p className="text-[11px] text-muted-foreground">
              System follows your OS preference at the moment you choose it. Inter is used when installed, with a
              system sans-serif fallback otherwise.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b border-border">
            <CardTitle className="flex items-center gap-2">
              <Clock className="size-4 text-accent" aria-hidden="true" />
              Session
            </CardTitle>
            <CardDescription>Access token lifetime is {formatMinutes(15)}; the refresh cookie rotates it.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 pt-4">
            <div className="rounded-md border border-border bg-muted/40 px-3 py-2">
              <p className="text-xs text-muted-foreground">Access token expires in</p>
              <p className="text-lg font-semibold tabular">
                {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => void refresh()}>
                <RefreshCw className="size-3.5" />
                Refresh session
              </Button>
              <Button variant="outline" size="sm" onClick={() => void logout()}>
                <LogOut className="size-3.5" />
                Sign out
              </Button>
            </div>
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Sessions end after 30 minutes of inactivity. A warning appears before expiry so you can extend the session.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b border-border">
            <CardTitle className="flex items-center gap-2">
              <Database className="size-4 text-accent" aria-hidden="true" />
              Browser storage
            </CardTitle>
            <CardDescription>This device keeps the case journal and saved table views locally.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 pt-4 text-sm">
            <Row label="Saved cases" value={String(journalCount)} />
            <Row label="Saved alert views" value={String(viewsCount)} />
            <p className="text-xs leading-relaxed text-muted-foreground">
              Clearing the journal removes locally saved investigation results. Server-side SARs and audit entries are
              untouched.
            </p>
            <Button variant="outline" size="sm" onClick={() => setClearOpen(true)} disabled={journalCount === 0}>
              <Trash2 className="size-3.5" />
              Clear case journal
            </Button>
          </CardContent>
        </Card>
      </div>

      {isAdmin && (
        <Card>
          <CardHeader className="border-b border-border">
            <CardTitle className="flex items-center gap-2">
              <Users className="size-4 text-accent" aria-hidden="true" />
              User administration
            </CardTitle>
            <CardDescription>
              {readOnly
                ? "This demo administrator is read-only: user creation and access changes are enforced off by the backend."
                : "Administrators can create users and enable or disable access."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
              <div className="space-y-1">
                <Label htmlFor="new-username" className="text-xs">Username</Label>
                <Input id="new-username" value={newUser.username} onChange={(event) => setNewUser({ ...newUser, username: event.target.value })} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="new-display" className="text-xs">Display name</Label>
                <Input id="new-display" value={newUser.displayName} onChange={(event) => setNewUser({ ...newUser, displayName: event.target.value })} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="new-password" className="text-xs">Password (min 12)</Label>
                <Input id="new-password" type="password" value={newUser.password} onChange={(event) => setNewUser({ ...newUser, password: event.target.value })} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="new-role" className="text-xs">Role</Label>
                <Select value={newUser.role} onValueChange={(value) => setNewUser({ ...newUser, role: value as Role })}>
                  <SelectTrigger id="new-role"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ROLES.map((role) => (
                      <SelectItem key={role} value={role}>{ROLE_LABELS[role]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-end">
                <Button
                  className="w-full"
                  onClick={() => createMutation.mutate()}
                  disabled={readOnly || createMutation.isPending || newUser.password.length < 12 || !newUser.username || !newUser.displayName}
                >
                  <Plus className="size-4" />
                  Create
                </Button>
              </div>
            </div>

            {usersQuery.isLoading ? (
              <Skeleton className="h-48 w-full" />
            ) : usersQuery.isError ? (
              <ErrorState
                message={usersQuery.error instanceof Error ? usersQuery.error.message : "Unable to load users."}
                onRetry={() => void usersQuery.refetch()}
              />
            ) : (usersQuery.data?.length ?? 0) === 0 ? (
              <EmptyState icon={UserCog} title="No users" description="Create the first user above." />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>User</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Enabled</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {usersQuery.data?.map((entry) => (
                    <TableRow key={entry.id}>
                      <TableCell>
                        <p className="text-[13px] font-medium">{entry.displayName}</p>
                        <p className="text-xs text-muted-foreground">@{entry.username}</p>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">{ROLE_LABELS[entry.role]}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={entry.enabled}
                            disabled={readOnly || toggleMutation.isPending || entry.id === user?.id}
                            onCheckedChange={(checked) => toggleMutation.mutate({ id: entry.id, enabled: checked })}
                            aria-label={`${entry.enabled ? "Disable" : "Enable"} ${entry.username}`}
                          />
                          <span className="text-xs text-muted-foreground">
                            {entry.enabled ? "Active" : "Disabled"}
                          </span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}

      {isAdmin && demoMode && (
        <Card>
          <CardHeader className="border-b border-border">
            <CardTitle className="flex items-center gap-2">
              <RotateCcw className="size-4 text-accent" aria-hidden="true" />
              Demo data
            </CardTitle>
            <CardDescription>
              Restore the smurfing, layering and benign false-positive scenarios. Users, sessions and the audit log are
              preserved.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-3 pt-4">
            <Button variant="outline" size="sm" onClick={() => resetMutation.mutate()} disabled={resetMutation.isPending}>
              <RotateCcw className="size-3.5" />
              {resetMutation.isPending ? "Resetting…" : "Reset demo scenarios"}
            </Button>
            <span className="text-xs text-muted-foreground">
              Synthetic data only. The reset is recorded through the normal application logs.
            </span>
          </CardContent>
        </Card>
      )}

      <p className="text-xs text-muted-foreground">
        Signed in since this session started · {user ? ROLE_LABELS[user.role] : ""} · {formatDateTimeIst(new Date().toISOString())}
      </p>

      <Dialog open={clearOpen} onOpenChange={setClearOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Clear the local case journal?</DialogTitle>
            <DialogDescription>
              This removes {journalCount} saved investigation result{journalCount === 1 ? "" : "s"} from this browser.
              Server-side SARs and audit entries remain. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setClearOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                clearCases();
                setJournalCount(0);
                setClearOpen(false);
                toast({ title: "Case journal cleared", variant: "success" });
              }}
            >
              <Trash2 className="size-4" />
              Clear journal
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="min-w-0 truncate text-[13px] font-medium">{value}</span>
    </div>
  );
}
