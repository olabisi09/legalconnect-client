"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  RiCheckboxCircleLine,
  RiErrorWarningLine,
  RiLoader4Line,
  RiTimeLine,
} from "@remixicon/react";
import { AppButton } from "@/components/app-button";
import { payLinkAPI } from "@/lib/api";
import { normalizeApiError } from "@/lib/error";
import { formatDateString, formatMoney } from "@/lib/formatter";
import type { PayLinkKind, PayLinkPayment, PayLinkView } from "@/types/pay";

/**
 * One key per link for this browser session, so a double click or a retry after a
 * failed redirect never starts two charges. A new key after a failed payment.
 */
function idempotencyKey(kind: PayLinkKind, token: string, fresh = false) {
  const store = `pay-key:${kind}:${token}`;
  try {
    if (!fresh) {
      const existing = sessionStorage.getItem(store);
      if (existing) return existing;
    }
    const key = crypto.randomUUID();
    sessionStorage.setItem(store, key);
    return key;
  } catch {
    return crypto.randomUUID();
  }
}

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

function Notice({
  tone,
  icon: Icon,
  title,
  children,
}: {
  tone: "good" | "bad" | "wait";
  icon: React.ElementType;
  title: string;
  children?: React.ReactNode;
}) {
  const styles = {
    good: "border-lc-ledger/30 bg-lc-ledger-pale text-lc-ledger",
    bad: "border-lc-stamp/30 bg-lc-stamp/10 text-lc-stamp",
    wait: "border-lc-ink/15 bg-lc-paper-warm text-lc-ink",
  }[tone];
  return (
    <div className={`flex items-start gap-3 rounded-[3px] border px-4 py-3 ${styles}`}>
      <Icon className="mt-0.5 size-5 shrink-0" />
      <div className="text-sm">
        <p className="font-medium">{title}</p>
        {children ? <div className="mt-1 text-[13px] opacity-90">{children}</div> : null}
      </div>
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

function PaymentResult({
  payment,
  view,
  onRetry,
  onCheckAgain,
  checking,
}: {
  payment: PayLinkPayment;
  view: PayLinkView | undefined;
  onRetry: () => void;
  onCheckAgain: () => void;
  checking: boolean;
}) {
  const amount = payment.amount != null ? formatMoney(payment.amount, payment.currency) : "Your payment";
  if (payment.status === "SUCCESSFUL") {
    return (
      <Notice tone="good" icon={RiCheckboxCircleLine} title="Payment received">
        {amount} was paid to {view?.firmName ?? "the firm"}. You can close this page;
        the firm has been told.
      </Notice>
    );
  }
  if (payment.status === "FAILED") {
    return (
      <div className="grid gap-3">
        <Notice tone="bad" icon={RiErrorWarningLine} title="The payment didn't go through">
          {payment.errorMessage ?? "Nothing was taken. You can try again."}
        </Notice>
        <AppButton onClick={onRetry}>Try again</AppButton>
      </div>
    );
  }
  // PENDING, PROCESSING or REVIEW: the provider hasn't settled it yet.
  return (
    <div className="grid gap-3">
      <Notice tone="wait" icon={RiTimeLine} title="Your payment is being processed">
        This can take a few minutes. Please don&apos;t pay again; check back shortly.
      </Notice>
      <AppButton variant="outline" loading={checking} loadingText="Checking..." onClick={onCheckAgain}>
        Check again
      </AppButton>
    </div>
  );
}

export function PayLink({ kind }: { kind: PayLinkKind }) {
  const { token } = useParams<{ token: string }>();
  const search = useSearchParams();
  const [error, setError] = useState<string | null>(null);

  const { data: view, isLoading, error: viewError, refetch } = useQuery({
    queryKey: ["pay-link", kind, token],
    queryFn: () => payLinkAPI.view({ kind, token }),
    enabled: Boolean(token),
    retry: false,
  });

  // The provider sends the payer back with its reference in a named parameter.
  const param = view?.callbackReferenceParam || "reference";
  const reference = search.get(param) || search.get("reference") || search.get("transRef");

  const confirm = useMutation({
    mutationFn: (ref: string) => payLinkAPI.confirm({ kind, token, reference: ref }),
    onSuccess: () => refetch(),
    onError: (e) => setError(normalizeApiError(e).message),
  });
  const checkout = useMutation({
    mutationFn: (fresh: boolean) =>
      payLinkAPI.checkout({ kind, token, idempotencyKey: idempotencyKey(kind, token, fresh) }),
    onSuccess: (payment) => {
      if (payment.checkoutUrl) window.location.assign(payment.checkoutUrl);
      else setError(payment.errorMessage ?? "The payment couldn't be started. Please try again.");
    },
    onError: (e) => setError(normalizeApiError(e).message),
  });

  // Confirm once when we come back from the provider.
  const confirmed = useRef(false);
  useEffect(() => {
    if (reference && view && !confirmed.current) {
      confirmed.current = true;
      confirm.mutate(reference);
    }
  }, [reference, view, confirm]);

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
        confirm.isPending || (!confirm.data && !error) ? (
          <Notice tone="wait" icon={RiLoader4Line} title="Checking your payment…" />
        ) : confirm.data ? (
          <PaymentResult
            payment={confirm.data}
            view={view}
            checking={confirm.isPending}
            onCheckAgain={() => confirm.mutate(reference)}
            onRetry={() => {
              setError(null);
              checkout.mutate(true);
            }}
          />
        ) : null
      ) : paidAlready ? (
        <Notice tone="good" icon={RiCheckboxCircleLine} title="Already paid">
          There&apos;s nothing left to pay on this {kind === "invoice" ? "invoice" : "request"}.
        </Notice>
      ) : linkDead ? (
        <Notice tone="bad" icon={RiErrorWarningLine} title={view.linkStatus === "REPLACED" ? "A newer link was sent" : "This link has expired"}>
          {view.linkStatus === "REPLACED"
            ? "Please use the link in the most recent email from your law firm."
            : "Please ask your law firm to send a new one."}
        </Notice>
      ) : !view.payable ? (
        <Notice tone="wait" icon={RiTimeLine} title="This can't be paid online right now">
          {view.status === "CANCELLED"
            ? "The firm has cancelled this request."
            : "Please contact your law firm to arrange payment."}
        </Notice>
      ) : (
        <div className="grid gap-2">
          <AppButton
            loading={checkout.isPending}
            loadingText="Taking you to payment..."
            onClick={() => {
              setError(null);
              checkout.mutate(false);
            }}
          >
            Pay {formatMoney(kind === "invoice" ? view.amountDue : view.amount, view.currency)}
          </AppButton>
          {kind === "trust" ? (
            <p className="text-center text-xs text-lc-slate">
              The payment provider&apos;s fee is added on top. The money goes into
              the firm&apos;s client account, held for you.
            </p>
          ) : null}
          {view.linkExpiresAt ? (
            <p className="text-center text-xs text-lc-slate">
              This link works until {formatDateString(view.linkExpiresAt)}.
            </p>
          ) : null}
        </div>
      )}

      {error ? (
        <Notice tone="bad" icon={RiErrorWarningLine} title="Something went wrong">
          {error}
        </Notice>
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
