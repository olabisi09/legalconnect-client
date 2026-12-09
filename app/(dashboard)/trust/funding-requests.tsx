"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { RiErrorWarningLine, RiHandCoinLine } from "@remixicon/react";
import { CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AppButton } from "@/components/app-button";
import { AppEmpty } from "@/components/app-empty";
import { DashboardCard } from "@/components/dashboard-card";
import {
  Notice,
  PayError,
  PaymentResult,
  toPayIssue,
  type PayIssue,
} from "@/components/payment-notice";
import { StatusBadge } from "@/components/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useFundingRequests, useRefreshBilling } from "@/hooks/features/use-billing";
import { usePaymentReturn } from "@/hooks/use-payment-return";
import { trustAPI } from "@/lib/api";
import { formatDate, formatMoney } from "@/lib/formatter";
import { callbackUrlFor, paymentKey } from "@/lib/payments";
import type { ClientFundingRequest } from "@/types/billing";
import { DashboardError } from "../dashboard/dashboard-error";

/** Our param on the callback URL: which request the client was paying. */
const REQUEST_PARAM = "request";

export function FundingRequests() {
  const { data, isLoading, isError, error, refetch } = useFundingRequests();
  const refresh = useRefreshBilling();
  const [payError, setPayError] = useState<{ id: string; issue: PayIssue } | null>(null);
  const [returned, setReturned] = useState<string | null>(null);

  const confirm = useMutation({
    mutationFn: (v: { id: string; reference: string }) => trustAPI.confirm(v),
    onSuccess: () => refresh(),
  });
  const pay = useMutation({
    mutationFn: ({ id, fresh }: { id: string; fresh: boolean }) =>
      trustAPI.pay({
        id,
        idempotencyKey: paymentKey(`trust:${id}`, fresh),
        callbackUrl: callbackUrlFor(`/trust?${REQUEST_PARAM}=${id}`),
      }),
    onSuccess: (payment, { id }) => {
      if (payment.checkoutUrl) window.location.assign(payment.checkoutUrl);
      else
        setPayError({
          id,
          issue: {
            message: payment.errorMessage ?? "The payment couldn't be started. Please try again.",
            errorCode: null,
          },
        });
    },
    onError: (e, { id }) => {
      const issue = toPayIssue(e);
      setPayError({ id, issue });
      // The firm stopped taking this online: refresh so Pay goes away.
      if (issue.errorCode === "ONLINE_PAYMENTS_UNAVAILABLE") refresh();
    },
  });
  const start = (id: string, fresh: boolean) => {
    setPayError(null);
    pay.mutate({ id, fresh });
  };

  const reference = usePaymentReturn({
    onReturn: (ref, params) => {
      const id = params.get(REQUEST_PARAM);
      setReturned(id);
      if (id) confirm.mutate({ id, reference: ref });
    },
  });

  const requests = data ?? [];
  const open = requests.filter((r) => r.status === "OPEN");
  const paid = requests.filter((r) => r.status !== "OPEN");

  return (
    <DashboardCard>
      <CardHeader>
        <CardTitle>Funding requests</CardTitle>
        <CardDescription>
          Money your firm has asked you to place in your client account, for example for court
          fees or a deposit.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {reference ? (
          returned ? (
            <PaymentResult
              payment={confirm.data}
              confirming={confirm.isPending}
              error={confirm.isError ? toPayIssue(confirm.error) : null}
              busy={confirm.isPending || pay.isPending}
              successText={(amount) =>
                `${amount} was added to your client account, held by your firm for you.`
              }
              onCheckAgain={() => confirm.mutate({ id: returned, reference })}
              onContinue={() => start(returned, false)}
              onRetry={() => start(returned, true)}
            />
          ) : (
            <Notice tone="wait" icon={RiErrorWarningLine} title="We'll confirm your payment shortly">
              If you completed payment, don&apos;t pay again; it will show here once confirmed.
            </Notice>
          )
        ) : null}

        {isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : isError ? (
          <DashboardError error={error} onRetry={() => refetch()} />
        ) : !requests.length ? (
          <AppEmpty
            title="No funding requests"
            description="When your firm asks you to fund your client account, it will show up here."
            icon={<RiHandCoinLine />}
          />
        ) : (
          <div className="flex flex-col divide-y divide-border">
            {[...open, ...paid].map((r) => (
              <RequestRow
                key={r.id}
                request={r}
                paying={pay.isPending && pay.variables?.id === r.id}
                issue={payError?.id === r.id ? payError.issue : null}
                onPay={() => start(r.id, false)}
              />
            ))}
          </div>
        )}
      </CardContent>
    </DashboardCard>
  );
}

function RequestRow({
  request: r,
  paying,
  issue,
  onPay,
}: {
  request: ClientFundingRequest;
  paying: boolean;
  issue: PayIssue | null;
  onPay: () => void;
}) {
  const isOpen = r.status === "OPEN";
  return (
    <div className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <p className="text-[13px] font-medium text-foreground">{r.purpose}</p>
        <p className="mt-0.5 font-plexmono text-[10.5px] text-muted-foreground">
          Requested {formatDate(r.requestedAt.slice(0, 10))}
          {r.paidAt ? ` · paid ${formatDate(r.paidAt.slice(0, 10))}` : ""}
        </p>
        {r.holdCondition ? (
          <p className="mt-1.5 text-xs text-muted-foreground">
            The firm will hold this money until: {r.holdCondition}
          </p>
        ) : null}
        {isOpen && !r.payableOnline ? (
          <p className="mt-1.5 text-xs text-muted-foreground">
            Your firm will tell you how to pay this.
          </p>
        ) : null}
        {issue ? (
          <div className="mt-2 max-w-md">
            {/* Try again keeps the same payment key, so it can never charge twice. */}
            <PayError issue={issue} busy={paying} onRetry={onPay} />
          </div>
        ) : null}
      </div>
      <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
        <span className="font-plexmono text-[15px] font-semibold tabular-nums">
          {formatMoney(r.amount, r.currency)}
        </span>
        {r.payableOnline ? (
          <>
            <AppButton size="sm" loading={paying} loadingText="Taking you to payment..." onClick={onPay}>
              Pay
            </AppButton>
            <span className="max-w-56 text-[11px] text-muted-foreground sm:text-right">
              The payment provider&apos;s fee is added on top, so the full amount reaches your account.
            </span>
          </>
        ) : (
          <StatusBadge value={isOpen ? "OPEN" : "COMPLETED"} label={isOpen ? "Open" : "Paid"} />
        )}
      </div>
    </div>
  );
}
