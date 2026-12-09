"use client";

import { use, useState } from "react";
import Link from "next/link";
import { useMutation } from "@tanstack/react-query";
import { RiArrowLeftSLine, RiDownload2Line, RiInformationLine } from "@remixicon/react";

import { CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AppButton } from "@/components/app-button";
import { DashboardCard } from "@/components/dashboard-card";
import {
  Notice,
  PayError,
  PaymentResult,
  toPayIssue,
  type PayIssue,
} from "@/components/payment-notice";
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
  useDownloadInvoice,
  useInvoice,
  useRefreshBilling,
} from "@/hooks/features/use-billing";
import { usePaymentReturn } from "@/hooks/use-payment-return";
import { billingAPI } from "@/lib/api";
import { normalizeApiError } from "@/lib/error";
import { formatDate, formatMoney } from "@/lib/formatter";
import { callbackUrlFor, paymentKey } from "@/lib/payments";
import { formatEnum } from "@/lib/utils";
import { PAYABLE_STATUSES, type ClientInvoiceDetail } from "@/types/billing";
import { DashboardError } from "../../dashboard/dashboard-error";
import { InvoiceStatus } from "../invoice-status";

function BackToInvoices() {
  return (
    <Link
      href="/invoices"
      className="inline-flex w-fit items-center gap-0.5 text-xs text-muted-foreground hover:text-foreground"
    >
      <RiArrowLeftSLine className="size-4" />
      All invoices
    </Link>
  );
}

export function InvoiceDetailSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <BackToInvoices />
      <DashboardCard>
        <CardContent className="space-y-3">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-7 w-1/3" />
          <Skeleton className="h-40 w-full" />
        </CardContent>
      </DashboardCard>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="font-plexmono text-[10px] uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="truncate text-[13px] text-foreground">{value}</dd>
    </div>
  );
}

function Total({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between gap-8 py-1 text-[13px] ${strong ? "border-t border-border pt-2 font-semibold" : "text-muted-foreground"}`}>
      <span>{label}</span>
      <span className="font-plexmono tabular-nums text-foreground">{value}</span>
    </div>
  );
}

/** Pay what's still owed: Credo checkout, then back here to confirm. */
function PayPanel({ invoice }: { invoice: ClientInvoiceDetail }) {
  const refresh = useRefreshBilling();
  const [error, setError] = useState<PayIssue | null>(null);
  const scope = `invoice:${invoice.id}`;
  const owed = invoice.amountDue > 0 && PAYABLE_STATUSES.includes(invoice.status);
  const online = invoice.onlinePaymentAvailable !== false;

  const confirm = useMutation({
    mutationFn: (reference: string) => billingAPI.confirm({ id: invoice.id, reference }),
    onSuccess: () => refresh(),
    onError: (e) => setError(toPayIssue(e)),
  });
  const pay = useMutation({
    mutationFn: (fresh: boolean) =>
      billingAPI.pay({
        id: invoice.id,
        idempotencyKey: paymentKey(scope, fresh),
        callbackUrl: callbackUrlFor(`/invoices/${invoice.id}`),
      }),
    onSuccess: (payment) => {
      if (payment.checkoutUrl) window.location.assign(payment.checkoutUrl);
      else
        setError({
          message: payment.errorMessage ?? "The payment couldn't be started. Please try again.",
          errorCode: null,
        });
    },
    onError: (e) => {
      setError(toPayIssue(e));
      // The firm stopped taking online payments: refresh so Pay goes away.
      if (toPayIssue(e).errorCode === "ONLINE_PAYMENTS_UNAVAILABLE") refresh();
    },
  });
  const start = (fresh: boolean) => {
    setError(null);
    pay.mutate(fresh);
  };

  const reference = usePaymentReturn({ onReturn: (ref) => confirm.mutate(ref) });

  if (reference) {
    return (
      <PaymentResult
        payment={confirm.data}
        confirming={confirm.isPending}
        error={confirm.isError ? error : null}
        busy={confirm.isPending || pay.isPending}
        onCheckAgain={() => confirm.mutate(reference)}
        onContinue={() => start(false)}
        onRetry={() => start(true)}
      />
    );
  }

  if (!owed) return null;
  if (!online) {
    return (
      <Notice tone="wait" icon={RiInformationLine} title="Online payment isn't available">
        Your firm doesn&apos;t take online payments yet. Please contact them to pay this invoice.
      </Notice>
    );
  }
  return (
    <div className="grid gap-2">
      <AppButton loading={pay.isPending} loadingText="Taking you to payment..." onClick={() => start(false)}>
        Pay {formatMoney(invoice.amountDue, invoice.currency)}
      </AppButton>
      <p className="text-xs text-muted-foreground">
        You&apos;ll pay securely on the payment provider&apos;s page, then come back here.
      </p>
      {/* Try again keeps the same payment key, so it can never charge twice. */}
      <PayError issue={error} busy={pay.isPending} onRetry={() => start(false)} />
    </div>
  );
}

export function InvoiceDetail({ params }: { params: Promise<{ invoiceId: string }> }) {
  const { invoiceId } = use(params);
  const { data: inv, isLoading, isError, error, refetch } = useInvoice(invoiceId);
  const download = useDownloadInvoice();

  if (isLoading) return <InvoiceDetailSkeleton />;

  if (isError || !inv) {
    return (
      <div className="flex flex-col gap-4">
        <BackToInvoices />
        <DashboardCard>
          <CardContent className="py-8">
            <DashboardError error={error} onRetry={() => refetch()} />
          </CardContent>
        </DashboardCard>
      </div>
    );
  }

  const cur = inv.currency;
  const period =
    inv.billingPeriodStart && inv.billingPeriodEnd
      ? `${formatDate(inv.billingPeriodStart)} – ${formatDate(inv.billingPeriodEnd)}`
      : "—";

  return (
    <div className="flex flex-col gap-4">
      <BackToInvoices />

      <DashboardCard>
        <CardContent className="flex flex-col gap-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <p className="font-plexmono text-[11px] uppercase tracking-wider text-lc-slate">Invoice</p>
              <h1 className="font-plexmono text-2xl font-medium text-foreground">{inv.invoiceNumber}</h1>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <InvoiceStatus status={inv.status} />
              <Button
                variant="outline"
                size="sm"
                disabled={download.isPending}
                onClick={() => download.mutate(inv)}
              >
                <RiDownload2Line className={download.isPending ? "animate-pulse" : ""} />
                PDF
              </Button>
            </div>
          </div>
          {download.isError ? (
            <p className="text-xs text-lc-stamp">{normalizeApiError(download.error).message}</p>
          ) : null}

          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Fact label="Sent" value={inv.sentAt ? formatDate(inv.sentAt.slice(0, 10)) : "—"} />
            <Fact label="Due" value={inv.dueDate ? formatDate(inv.dueDate) : "—"} />
            <Fact label="Period" value={period} />
            <Fact label="Paid" value={inv.paidAt ? formatDate(inv.paidAt.slice(0, 10)) : "—"} />
          </dl>

          <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
            <div className="min-w-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Item</TableHead>
                    <TableHead className="hidden text-right sm:table-cell">Qty</TableHead>
                    <TableHead className="hidden text-right sm:table-cell">Rate</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {inv.lineItems.length ? (
                    inv.lineItems.map((li, i) => (
                      <TableRow key={i}>
                        <TableCell className="max-w-0 w-full whitespace-normal py-2.5">
                          <p className="text-[13px] text-foreground">{li.description}</p>
                          <p className="font-plexmono text-[10.5px] text-muted-foreground">
                            {formatEnum(li.itemType)}
                            {li.entryDate ? ` · ${formatDate(li.entryDate)}` : ""}
                          </p>
                        </TableCell>
                        <TableCell className="hidden text-right font-plexmono text-[12px] tabular-nums sm:table-cell">
                          {li.quantity}
                        </TableCell>
                        <TableCell className="hidden text-right font-plexmono text-[12px] tabular-nums sm:table-cell">
                          {formatMoney(li.rate, cur)}
                        </TableCell>
                        <TableCell className="text-right font-plexmono text-[12px] tabular-nums">
                          {formatMoney(li.amount, cur)}
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={4} className="py-6 text-center text-xs text-muted-foreground">
                        No line items.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
              {inv.notes ? (
                <p className="mt-4 whitespace-pre-line text-[13px] leading-relaxed text-muted-foreground">
                  {inv.notes}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-4">
              <div>
                <Total label="Subtotal" value={formatMoney(inv.subtotal, cur)} />
                <Total label="Tax" value={formatMoney(inv.tax, cur)} />
                <Total label="Total" value={formatMoney(inv.total, cur)} />
                {inv.amountPaid ? <Total label="Paid" value={`− ${formatMoney(inv.amountPaid, cur)}`} /> : null}
                <Total label="Owed" strong value={formatMoney(inv.amountDue, cur)} />
              </div>
              <PayPanel invoice={inv} />
            </div>
          </div>
        </CardContent>
      </DashboardCard>
    </div>
  );
}
