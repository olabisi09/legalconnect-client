"use client";

import { CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DashboardCard } from "@/components/dashboard-card";
import { Skeleton } from "@/components/ui/skeleton";
import { useBillingOverview } from "@/hooks/features/use-billing";
import { formatMoney } from "@/lib/formatter";
import { InvoicesTable } from "./invoices-table";

function Outstanding() {
  const { data, isLoading } = useBillingOverview();
  if (isLoading) return <Skeleton className="h-10 w-48" />;
  if (!data) return null;
  return (
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <span className="font-plexmono text-2xl font-semibold tabular-nums">
        {formatMoney(data.totalOutstanding, null)}
      </span>
      <span className="text-xs text-muted-foreground">
        {data.unpaidInvoiceCount
          ? `owed across ${data.unpaidInvoiceCount} unpaid invoice${data.unpaidInvoiceCount === 1 ? "" : "s"}`
          : "Nothing owed. You're all paid up."}
      </span>
      {data.unpaidInvoiceCount && data.onlinePaymentAvailable === false ? (
        <span className="w-full text-xs text-muted-foreground">
          Your firm doesn&apos;t take online payments yet; contact them to pay.
        </span>
      ) : null}
    </div>
  );
}

export function InvoicesList() {
  return (
    <DashboardCard>
      <CardHeader>
        <CardTitle>Invoices</CardTitle>
        <CardDescription>Invoices your law firm has sent you. Open one to pay it online.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <Outstanding />
        <InvoicesTable />
      </CardContent>
    </DashboardCard>
  );
}
