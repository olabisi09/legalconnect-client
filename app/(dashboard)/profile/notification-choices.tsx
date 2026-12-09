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
    channel: "email",
    field: "emailNotifications",
    title: "Email",
    short: "Email",
    hint: "Sent to the email address you sign in with.",
  },
  {
    channel: "inApp",
    field: "inAppNotifications",
    title: "In the portal",
    short: "Portal",
    hint: "The bell at the top of each page.",
  },
] as const;

export function NotificationChoicesCard() {
  const { data: types, isLoading: typesLoading } = useNotificationTypes();
  const { data: prefs, isLoading: prefsLoading } = useNotificationPreferences();
  const update = useUpdateNotificationPreferences();
  const loading = typesLoading || prefsLoading;
  const someChannelOff = prefs ? !prefs.emailNotifications || !prefs.inAppNotifications : false;

  return (
    <DashboardCard className="lg:col-span-2">
      <CardHeader>
        <CardTitle>Notifications</CardTitle>
        <CardDescription>How and when your firm lets you know about your cases.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {loading ? (
          <Skeleton className="h-40 w-full" />
        ) : !prefs || !types ? (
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

            <div className="overflow-x-auto rounded-[3px] border border-border">
              <table className="w-full text-[13px]">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th className="px-4 py-2.5 font-plexmono text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                      What you&apos;re told about
                    </th>
                    {CHANNELS.map((c) => (
                      <th
                        key={c.channel}
                        className="w-20 px-4 py-2.5 text-center font-plexmono text-[10px] font-semibold uppercase tracking-wide text-muted-foreground"
                      >
                        {c.short}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {types.map((t) => {
                    const choice = prefs.types[t.type] ?? { email: true, inApp: true };
                    return (
                      <tr key={t.type}>
                        <td className="px-4 py-2.5">
                          {t.label}
                          {!t.canTurnOff ? (
                            <span className="ml-2 font-plexmono text-[10px] uppercase text-muted-foreground">
                              Always sent
                            </span>
                          ) : null}
                        </td>
                        {CHANNELS.map((c) => (
                          <td key={c.channel} className="px-4 py-2.5 text-center">
                            <Switch
                              size="sm"
                              checked={t.canTurnOff ? choice[c.channel] : true}
                              disabled={!t.canTurnOff}
                              className={!prefs[c.field] && t.canTurnOff ? "opacity-50" : undefined}
                              onCheckedChange={(v: boolean) =>
                                update.mutate({ types: { [t.type]: { [c.channel]: v } } })
                              }
                              aria-label={`${t.label}: ${c.short.toLowerCase()}`}
                            />
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-muted-foreground">
              A notice is sent only when both its own switch and the switch above are on.
              {someChannelOff
                ? " Faded switches are under a way you've turned off; your choice is kept for when you turn it back on."
                : ""}
            </p>
          </>
        )}
      </CardContent>
    </DashboardCard>
  );
}
