"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  RiCheckboxCircleLine,
  RiErrorWarningLine,
  RiLoader4Line,
  RiTimeLine,
} from "@remixicon/react";
import { AppButton } from "@/components/app-button";
import {
  Notice,
  PayError,
  PaymentResult,
  toPayIssue,
  type PayIssue,
} from "@/components/payment-notice";
import { usePaymentReturn } from "@/hooks/use-payment-return";
import { payLinkAPI } from "@/lib/api";
import { formatDateString, formatMoney } from "@/lib/formatter";
import { paymentKey } from "@/lib/payments";
import type { PayLinkKind, PayLinkView } from "@/types/pay";

function Row({ label, value, strong }: { label: string; value: React.ReactNode; strong?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-lc-ink/10 py-2.5 last:border-b-0">
      <span className="font-plexmono text-[10.5px] uppercase tracking-wide text-lc-slate">{label}</span>
      <span className={`text-right text-[13px] tabular-nums text-lc-ink ${strong ? "font-semibold" : "font-medium"}`}>
        {value}
      </span>
    </div>
  );
}

/** What the payer is asked for: the invoice's balance or the trust funding amount. */
function Summary({ kind, view }: { kind: PayLinkKind; view: PayLinkView }) {
  const cur = view.currency;
  return (
    <div className="rounded-[3px] border border-lc-ink/12 bg-white/60 px-4 py-2">
      {kind === "invoice" ? (
        <>
          <Row label="Invoice" value={view.invoiceNumber ?? "—"} />
          <Row label="Total" value={formatMoney(view.total, cur)} />
          {view.amountPaid ? <Row label="Paid so far" value={formatMoney(view.amountPaid, cur)} /> : null}
          <Row label="Due now" strong value={formatMoney(view.amountDue, cur)} />
          {view.dueDate ? <Row label="Due date" value={formatDateString(view.dueDate)} /> : null}
        </>
      ) : (
        <>
          <Row label="For" value={view.purpose ?? "—"} />
          <Row label="Amount" strong value={formatMoney(view.amount, cur)} />
          {view.holdCondition ? <Row label="Held until" value={view.holdCondition} /> : null}
        </>
      )}
    </div>
  );
}

export function PayLink({ kind }: { kind: PayLinkKind }) {
  const { token } = useParams<{ token: string }>();
  const [error, setError] = useState<PayIssue | null>(null);
  const scope = `${kind}:${token}`;

  const { data: view, isLoading, error: viewError, refetch } = useQuery({
    queryKey: ["pay-link", kind, token],
    queryFn: () => payLinkAPI.view({ kind, token }),
    enabled: Boolean(token),
    retry: false,
  });

  const confirm = useMutation({
    mutationFn: (reference: string) => payLinkAPI.confirm({ kind, token, reference }),
    onSuccess: () => refetch(),
    onError: (e) => setError(toPayIssue(e)),
  });
  const checkout = useMutation({
    mutationFn: (fresh: boolean) =>
      payLinkAPI.checkout({ kind, token, idempotencyKey: paymentKey(scope, fresh) }),
    onSuccess: (payment) => {
      if (payment.checkoutUrl) window.location.assign(payment.checkoutUrl);
      else
        setError({
          message: payment.errorMessage ?? "The payment couldn't be started. Please try again.",
          errorCode: null,
        });
    },
    onError: (e) => setError(toPayIssue(e)),
  });

  // Back from the provider: confirm once, with the reference it sent.
  const reference = usePaymentReturn({
    param: view?.callbackReferenceParam,
    ready: Boolean(view),
    onReturn: (ref) => confirm.mutate(ref),
  });

  const pay = (fresh: boolean) => {
    setError(null);
    checkout.mutate(fresh);
  };

  const title = kind === "invoice" ? "Pay your invoice" : "Fund your client account";

  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-sm text-lc-slate">
        <RiLoader4Line className="size-4 animate-spin" />
        Loading…
      </div>
    );
  }

  if (viewError || !view) {
    return (
      <Notice tone="bad" icon={RiErrorWarningLine} title="This link isn't valid">
        Please use the link in the most recent email from your law firm, or contact them.
      </Notice>
    );
  }

  // Invoices and trust funding requests both report PAID once settled.
  const paidAlready = view.status === "PAID";
  const linkDead = view.linkStatus === "EXPIRED" || view.linkStatus === "REPLACED";

  return (
    <div className="grid gap-5">
      <div className="text-center">
        <p className="font-plexmono text-[11px] font-semibold uppercase tracking-[0.14em] text-lc-stamp">
          {view.firmName ?? "Your law firm"}
        </p>
        <h1 className="mt-2 font-newsreader text-[28px] font-medium text-lc-ink">{title}</h1>
        {view.recipientName ? (
          <p className="mt-1.5 text-sm text-lc-slate">For {view.recipientName}</p>
        ) : null}
      </div>

      <Summary kind={kind} view={view} />

      {reference ? (
        <PaymentResult
          payment={confirm.data}
          confirming={confirm.isPending}
          error={confirm.isError ? error : null}
          payee={view.firmName}
          successText={
            kind === "trust"
              ? (amount) =>
                  `${amount} was added to your client account with ${view.firmName ?? "your law firm"}.`
              : undefined
          }
          busy={confirm.isPending || checkout.isPending}
          onCheckAgain={() => confirm.mutate(reference)}
          onContinue={() => pay(false)}
          onRetry={() => pay(true)}
        />
      ) : paidAlready ? (
        <Notice tone="good" icon={RiCheckboxCircleLine} title="Already paid">
          There&apos;s nothing left to pay on this {kind === "invoice" ? "invoice" : "request"}.
        </Notice>
      ) : linkDead ? (
        <Notice
          tone="bad"
          icon={RiErrorWarningLine}
          title={view.linkStatus === "REPLACED" ? "A newer link was sent" : "This link has expired"}
        >
          {view.linkStatus === "REPLACED"
            ? "Please use the link in the most recent email from your law firm."
            : "Please ask your law firm to send a new one."}
        </Notice>
      ) : !view.payable ? (
        <Notice tone="wait" icon={RiTimeLine} title="Nothing to pay online">
          {view.status === "CANCELLED" || view.status === "VOIDED"
            ? "The firm has cancelled this request."
            : "Please contact your law firm to arrange payment."}
        </Notice>
      ) : (
        <div className="grid gap-2">
          <AppButton
            loading={checkout.isPending}
            loadingText="Taking you to payment..."
            onClick={() => pay(false)}
          >
            Pay {formatMoney(kind === "invoice" ? view.amountDue : view.amount, view.currency)}
          </AppButton>
          {kind === "trust" ? (
            <p className="text-center text-xs text-lc-slate">
              The payment provider&apos;s fee is added on top, so the full amount
              reaches the firm&apos;s client account, held for you.
            </p>
          ) : null}
          {view.linkExpiresAt ? (
            <p className="text-center text-xs text-lc-slate">
              This link works until {formatDateString(view.linkExpiresAt)}.
            </p>
          ) : null}
        </div>
      )}

      {/* Try again keeps the same payment key, so it can never charge twice. */}
      {!confirm.isError ? (
        <PayError issue={error} busy={checkout.isPending} onRetry={() => pay(false)} />
      ) : null}

      {view.portalAvailable ? (
        <p className="text-center text-xs text-lc-slate">
          Have a client portal account?{" "}
          <Link href="/login" className="font-medium text-lc-ink underline underline-offset-2">
            Sign in
          </Link>{" "}
          to see all your invoices.
        </p>
      ) : null}
    </div>
  );
}
