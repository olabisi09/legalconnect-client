"use client";

import {
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DashboardCard } from "@/components/dashboard-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  useNotificationPreferences,
  useNotificationTypes,
  useUpdateNotificationPreferences,
} from "@/hooks/features/use-notifications";

const CHANNELS = [
  {
    field: "emailNotifications",
    title: "Email",
    hint: "Sent to the email address you sign in with.",
  },
  {
    field: "inAppNotifications",
    title: "In the portal",
    hint: "The bell at the top of each page.",
  },
] as const;

export function NotificationChoicesCard() {
  const { data: types, isLoading: typesLoading } = useNotificationTypes();
  const { data: prefs, isLoading: prefsLoading } = useNotificationPreferences();
  const update = useUpdateNotificationPreferences();
  const loading = typesLoading || prefsLoading;

  return (
    <DashboardCard className="lg:col-span-2">
      <CardHeader>
        <CardTitle>Notifications</CardTitle>
        <CardDescription>How your firm lets you know about new invoices and requests.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {loading ? (
          <Skeleton className="h-28 w-full" />
        ) : !prefs ? (
          <p className="text-[13px] text-muted-foreground">
            Your notification choices couldn&apos;t be loaded. Refresh the page to try again.
          </p>
        ) : (
          <>
            <div className="divide-y divide-border rounded-[3px] border border-border">
              {CHANNELS.map((c) => (
                <div key={c.field} className="flex items-center justify-between gap-4 px-4 py-3">
                  <div>
                    <p className="text-[13px] font-medium">{c.title}</p>
                    <p className="text-xs text-muted-foreground">{c.hint}</p>
                  </div>
                  <Switch
                    checked={prefs[c.field]}
                    onCheckedChange={(v: boolean) => update.mutate({ [c.field]: v })}
                    aria-label={`${c.title} notifications`}
                  />
                </div>
              ))}
            </div>
            {types?.length ? (
              <div>
                <p className="font-plexmono text-[10.5px] uppercase tracking-wide text-muted-foreground">
                  What you&apos;re told about
                </p>
                <ul className="mt-2 flex flex-col gap-1.5 text-[13px]">
                  {types.map((t) => (
                    <li key={t.type} className="flex items-center justify-between gap-3">
                      <span>{t.label}</span>
                      {!t.canTurnOff ? (
                        <span className="font-plexmono text-[10px] uppercase text-muted-foreground">
                          Always sent
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
                {types.every((t) => !t.canTurnOff) ? (
                  <p className="mt-3 text-xs text-muted-foreground">
                    These can&apos;t be turned off one by one, because they ask you to pay or act.
                  </p>
                ) : null}
              </div>
            ) : null}
          </>
        )}
      </CardContent>
    </DashboardCard>
  );
}
