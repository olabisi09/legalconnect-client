"use client";

import {
  RiCheckboxCircleLine,
  RiErrorWarningLine,
  RiLoader4Line,
  RiTimeLine,
} from "@remixicon/react";
import { AppButton } from "@/components/app-button";
import { formatMoney } from "@/lib/formatter";
import type { PayLinkPayment } from "@/types/pay";

export function Notice({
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
      <Icon className={`mt-0.5 size-5 shrink-0 ${Icon === RiLoader4Line ? "animate-spin" : ""}`} />
      <div className="text-sm">
        <p className="font-medium">{title}</p>
        {children ? <div className="mt-1 text-[13px] opacity-90">{children}</div> : null}
      </div>
    </div>
  );
}

/**
 * What happened after the client came back from checkout.
 * SUCCESSFUL paid · PROCESSING/REVIEW being confirmed · PENDING not finished · FAILED not paid.
 */
export function PaymentResult({
  payment,
  confirming,
  error,
  payee,
  onContinue,
  onRetry,
  onCheckAgain,
  busy,
}: {
  payment: PayLinkPayment | undefined;
  confirming: boolean;
  error?: string | null;
  payee?: string | null;
  onContinue: () => void;
  onRetry: () => void;
  onCheckAgain: () => void;
  busy?: boolean;
}) {
  if (confirming && !payment) {
    return <Notice tone="wait" icon={RiLoader4Line} title="Checking your payment…" />;
  }
  if (!payment) {
    return error ? (
      <div className="grid gap-3">
        <Notice tone="bad" icon={RiErrorWarningLine} title="We couldn't check your payment">
          {/[.!?]$/.test(error.trim()) ? error.trim() : `${error.trim()}.`} If you completed
          payment, don&apos;t pay again; the firm will see it shortly.
        </Notice>
        <AppButton variant="outline" loading={busy} loadingText="Checking..." onClick={onCheckAgain}>
          Check again
        </AppButton>
      </div>
    ) : null;
  }
  const amount =
    payment.amount != null ? formatMoney(payment.amount, payment.currency) : "Your payment";

  switch (payment.status) {
    case "SUCCESSFUL":
      return (
        <Notice tone="good" icon={RiCheckboxCircleLine} title="Payment received">
          {amount} was paid to {payee ?? "your law firm"}. A receipt will be on its way.
        </Notice>
      );
    case "FAILED":
      return (
        <div className="grid gap-3">
          <Notice tone="bad" icon={RiErrorWarningLine} title="The payment didn't go through">
            {payment.errorMessage ?? "Nothing was taken. You can try again."}
          </Notice>
          <AppButton loading={busy} loadingText="Taking you to payment..." onClick={onRetry}>
            Try again
          </AppButton>
        </div>
      );
    case "PENDING":
      return (
        <div className="grid gap-3">
          <Notice tone="wait" icon={RiTimeLine} title="Payment not finished">
            You started a payment but didn&apos;t complete it. Nothing has been taken.
          </Notice>
          <AppButton loading={busy} loadingText="Taking you to payment..." onClick={onContinue}>
            Continue to payment
          </AppButton>
        </div>
      );
    default:
      // PROCESSING or REVIEW: received, the provider is still confirming it.
      return (
        <div className="grid gap-3">
          <Notice tone="wait" icon={RiTimeLine} title="Payment received, being confirmed">
            This can take a few minutes and finishes on its own. Please don&apos;t pay again.
          </Notice>
          <AppButton variant="outline" loading={busy} loadingText="Checking..." onClick={onCheckAgain}>
            Check again
          </AppButton>
        </div>
      );
  }
}
