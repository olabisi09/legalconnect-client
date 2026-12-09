"use client";

import { toast } from "sonner";
import {
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DashboardCard } from "@/components/dashboard-card";
import { AppButton } from "@/components/app-button";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSessions, useSignOutOthers, useSignOutSession } from "@/hooks/features/use-sessions";
import { formatDateTimeString } from "@/lib/formatter";
import type { ClientSession } from "@/types/session";

function deviceName(s: ClientSession) {
  if (s.device) return s.device;
  const parts = [s.browser, s.os].filter(Boolean);
  return parts.length ? parts.join(" on ") : "Unknown device";
}

export function SessionsCard() {
  const { data: sessions, isLoading } = useSessions();
  const signOut = useSignOutSession();
  const signOutOthers = useSignOutOthers();
  const others = (sessions ?? []).filter((s) => !s.current);

  return (
    <DashboardCard className="lg:col-span-1">
      <CardHeader>
        <CardTitle>Where you&apos;re signed in</CardTitle>
        <CardDescription>Sign out any device you don&apos;t recognise.</CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-28 w-full" />
        ) : (
          <div className="divide-y divide-border rounded-[3px] border border-border">
            {(sessions ?? []).map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-3 px-3 py-2.5 text-[13px]">
                <div className="min-w-0">
                  <p className="truncate font-medium">
                    {deviceName(s)}
                    {s.current ? (
                      <span className="ml-2 rounded-full bg-lc-ledger-pale px-2 py-0.5 font-plexmono text-[10px] uppercase text-lc-ledger">
                        This device
                      </span>
                    ) : null}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {s.ipAddress ? `${s.ipAddress} · ` : ""}
                    last active {formatDateTimeString(s.lastActiveAt ?? s.createdAt)}
                  </p>
                </div>
                {!s.current ? (
                  <Button
                    variant="outline"
                    size="xs"
                    disabled={signOut.isPending}
                    onClick={async () => {
                      await signOut.mutateAsync(s.id);
                      toast.success("Signed out that device");
                    }}
                  >
                    Sign out
                  </Button>
                ) : null}
              </div>
            ))}
            {!sessions?.length ? (
              <p className="px-3 py-2.5 text-[13px] text-muted-foreground">No devices to show.</p>
            ) : null}
          </div>
        )}
      </CardContent>
      {others.length ? (
        <CardFooter className="justify-end rounded-none border-t bg-background">
          <AppButton
            variant="outline"
            loading={signOutOthers.isPending}
            loadingText="Signing out…"
            onClick={async () => {
              const r = await signOutOthers.mutateAsync();
              toast.success(
                `Signed out ${r.signedOut} other ${r.signedOut === 1 ? "device" : "devices"}`,
              );
            }}
          >
            Sign out all other devices
          </AppButton>
        </CardFooter>
      ) : null}
    </DashboardCard>
  );
}
