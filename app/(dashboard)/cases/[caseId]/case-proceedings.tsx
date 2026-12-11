"use client";

import { RiScales3Line } from "@remixicon/react";
import { CardContent } from "@/components/ui/card";
import { DashboardCard } from "@/components/dashboard-card";
import { AppEmpty } from "@/components/app-empty";
import { Skeleton } from "@/components/ui/skeleton";
import { useCaseProceedings, useProceedingLabels } from "@/hooks/features/use-proceedings";
import { useRedirectIfRemovedFromCase } from "@/hooks/use-case-access";
import { formatDate } from "@/lib/formatter";
import { cn } from "@/lib/utils";
import { DashboardError } from "../../dashboard/dashboard-error";

/** Where the case is being heard: each court, arbitration or appeal, in order. */
export function CaseProceedings({ caseId }: { caseId: string }) {
  const { data, isLoading, isError, error, refetch } = useCaseProceedings(caseId);
  useRedirectIfRemovedFromCase(error);
  const label = useProceedingLabels();
  const proceedings = data ?? [];

  return (
    <DashboardCard>
      <CardContent className="flex flex-col gap-3">
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : isError ? (
          <div className="py-8">
            <DashboardError error={error} onRetry={() => refetch()} />
          </div>
        ) : proceedings.length === 0 ? (
          <div className="py-8">
            <AppEmpty
              title="No court details yet"
              description="Once your case is filed, the court and suit number show up here."
              icon={<RiScales3Line />}
            />
          </div>
        ) : (
          <ol className="space-y-3">
            {proceedings.map((p, i) => (
              <li
                key={p.id ?? i}
                className={cn(
                  "rounded-[3px] border border-border px-4 py-3",
                  p.current && "border-primary/40 bg-primary/5",
                )}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[13px] font-medium text-foreground">{label("proceedingKind", p.kind)}</span>
                  {p.current ? (
                    <span className="rounded-[3px] bg-primary px-1.5 py-0.5 text-[10.5px] font-medium text-primary-foreground">
                      Now
                    </span>
                  ) : null}
                  <span className="text-[11.5px] text-muted-foreground">{label("proceedingStatus", p.status)}</span>
                </div>
                <p className="mt-1 text-[13px] text-foreground">{p.displayName || p.courtName || "Court to be confirmed"}</p>
                <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                  {[
                    p.suitNumber ? `Suit ${p.suitNumber}` : null,
                    p.judgeName,
                    p.clientRole ? `You are the ${label("proceedingRole", p.clientRole).toLowerCase()}` : null,
                    p.filedOn ? `Filed ${formatDate(p.filedOn)}` : null,
                    p.concludedOn ? `Concluded ${formatDate(p.concludedOn)}` : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                {p.outcome ? (
                  <p className="mt-1 text-[12px] text-foreground">
                    <span className="text-muted-foreground">Outcome: </span>
                    {label("proceedingOutcome", p.outcome)}
                  </p>
                ) : null}
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </DashboardCard>
  );
}
