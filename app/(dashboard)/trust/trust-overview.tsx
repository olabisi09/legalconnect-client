"use client";

import { useState } from "react";
import { RiBankLine, RiDownload2Line } from "@remixicon/react";
import { CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AppEmpty } from "@/components/app-empty";
import { DashboardCard } from "@/components/dashboard-card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useDownloadStatement,
  useTrustAccounts,
  useTrustTransactions,
} from "@/hooks/features/use-billing";
import { normalizeApiError } from "@/lib/error";
import { formatDate, formatMoney } from "@/lib/formatter";
import { formatEnum } from "@/lib/utils";
import type { ClientTrustAccount } from "@/types/billing";
import { DashboardError } from "../dashboard/dashboard-error";
import { FundingRequests } from "./funding-requests";

export function TrustSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

function Statement({ account }: { account: ClientTrustAccount }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const download = useDownloadStatement();
  return (
    <div className="flex flex-wrap items-end gap-2">
      <label className="grid gap-1 text-[10.5px] uppercase tracking-wide text-muted-foreground">
        From
        <Input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className="h-8 w-38" />
      </label>
      <label className="grid gap-1 text-[10.5px] uppercase tracking-wide text-muted-foreground">
        To
        <Input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className="h-8 w-38" />
      </label>
      <Button
        variant="outline"
        size="sm"
        disabled={download.isPending}
        onClick={() =>
          download.mutate({ accountId: account.id, from: from || undefined, to: to || undefined })
        }
      >
        <RiDownload2Line className={download.isPending ? "animate-pulse" : ""} />
        Statement PDF
      </Button>
      {download.isError ? (
        <p className="w-full text-xs text-lc-stamp">{normalizeApiError(download.error).message}</p>
      ) : null}
    </div>
  );
}

function Movements({ account }: { account: ClientTrustAccount }) {
  const { data, isLoading, isError, error, refetch } = useTrustTransactions(account.id);
  if (isLoading) return <Skeleton className="h-32 w-full" />;
  if (isError) return <DashboardError error={error} onRetry={() => refetch()} />;
  if (!data?.length)
    return <p className="py-6 text-center text-xs text-muted-foreground">No money has moved yet.</p>;
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Date</TableHead>
          <TableHead>Details</TableHead>
          <TableHead className="text-right">Amount</TableHead>
          <TableHead className="hidden text-right sm:table-cell">Balance</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.map((t) => {
          // Money in when the balance went up (reversals included).
          const moneyIn = t.balanceAfter >= t.balanceBefore;
          return (
            <TableRow key={t.id}>
              <TableCell className="font-plexmono text-[11px] text-muted-foreground">
                {formatDate(t.transactionDate)}
              </TableCell>
              <TableCell className="max-w-0 w-full whitespace-normal">
                <p className="text-[13px] text-foreground">{t.description || formatEnum(t.transactionType)}</p>
                <p className="font-plexmono text-[10.5px] text-muted-foreground">
                  {formatEnum(t.transactionType)}
                  {t.reference ? ` · ${t.reference}` : ""}
                </p>
              </TableCell>
              <TableCell
                className={`text-right font-plexmono text-[12px] tabular-nums ${moneyIn ? "text-lc-ledger" : "text-foreground"}`}
              >
                {moneyIn ? "+" : "−"}
                {formatMoney(Math.abs(t.amount), account.currency)}
              </TableCell>
              <TableCell className="hidden text-right font-plexmono text-[12px] tabular-nums text-muted-foreground sm:table-cell">
                {formatMoney(t.balanceAfter, account.currency)}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

function Accounts() {
  const { data, isLoading, isError, error, refetch } = useTrustAccounts();
  const [selected, setSelected] = useState<string | null>(null);
  const accounts = data ?? [];
  const account = accounts.find((a) => a.id === selected) ?? accounts[0];

  return (
    <DashboardCard>
      <CardHeader>
        <CardTitle>Your client account</CardTitle>
        <CardDescription>
          Money your firm holds on your behalf. It stays yours until it&apos;s used for your matter.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {isLoading ? (
          <Skeleton className="h-32 w-full" />
        ) : isError ? (
          <DashboardError error={error} onRetry={() => refetch()} />
        ) : !account ? (
          <AppEmpty
            title="No client account yet"
            description="When your firm holds money for you, the account will show up here."
            icon={<RiBankLine />}
          />
        ) : (
          <>
            {accounts.length > 1 ? (
              <div className="flex flex-wrap gap-1.5">
                {accounts.map((a) => (
                  <button
                    key={a.id}
                    onClick={() => setSelected(a.id)}
                    className={`rounded-full border px-3 py-1 text-xs ${a.id === account.id ? "border-foreground bg-foreground text-background" : "border-border text-muted-foreground hover:text-foreground"}`}
                  >
                    {a.accountName}
                  </button>
                ))}
              </div>
            ) : null}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="font-plexmono text-[10.5px] uppercase tracking-wide text-muted-foreground">
                  {account.accountName} · {account.accountNumber}
                </p>
                <p className="font-plexmono text-3xl font-semibold tabular-nums">
                  {formatMoney(account.balance, account.currency)}
                </p>
              </div>
              <Statement account={account} />
            </div>
            <Movements account={account} />
          </>
        )}
      </CardContent>
    </DashboardCard>
  );
}

export function TrustOverview() {
  return (
    <div className="flex flex-col gap-4">
      <FundingRequests />
      <Accounts />
    </div>
  );
}
