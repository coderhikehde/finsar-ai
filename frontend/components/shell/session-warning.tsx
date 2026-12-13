"use client";

import { Clock, LogOut } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/auth/auth-provider";
import { formatMinutes } from "@/lib/format";

export function SessionWarning() {
  const { sessionWarning, expiresInSeconds, refresh, dismissWarning, logout } = useAuth();
  if (!sessionWarning) return null;

  const seconds = expiresInSeconds ?? 0;
  const countdown =
    seconds >= 60 ? `${Math.floor(seconds / 60)} min ${seconds % 60} s` : `${seconds} s`;

  return (
    <Dialog open onOpenChange={(open) => (!open ? dismissWarning() : undefined)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Clock className="size-4 text-warning" aria-hidden="true" />
            {sessionWarning === "idle" ? "You have been inactive" : "Your session is about to expire"}
          </DialogTitle>
          <DialogDescription>
            {sessionWarning === "idle"
              ? `For security, sessions end after 30 minutes of inactivity (${formatMinutes(30)}). Continue to stay signed in.`
              : `Your access token expires in ${countdown}. Continue to extend the session, or sign out.`}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              void logout();
            }}
          >
            <LogOut className="size-4" />
            Sign out
          </Button>
          <Button
            onClick={() => {
              void refresh().then(() => dismissWarning());
            }}
          >
            Stay signed in
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
