"use client";

import {
  RiCheckboxCircleLine,
  RiErrorWarningLine,
  RiLoader4Line,
  RiTimeLine,
} from "@remixicon/react";
import { AppButton } from "@/components/app-button";
import { formatMoney } from "@/lib/formatter";
import { normalizeApiError } from "@/lib/error";
import type { PayLinkPayment } from "@/types/pay";

/** A payment call's failure: the backend's plain message, and its code when it sent one. */
export type PayIssue = { message: string; errorCode: string | null };

export const toPayIssue = (e: unknown): PayIssue => {
  const { message, errorCode } = normalizeApiError(e);
  return { message, errorCode };
};

/** Provider down (503): the same payment can safely be tried again. */
export const canRetrySamePayment = (issue: PayIssue | null) =>
  issue?.errorCode === "PAYMENT_PROVIDER_UNAVAILABLE";

/** Why a payment couldn't start, with Try again when retrying can help. */
export function PayError({
  issue,
  onRetry,
  busy,
}: {
  issue: PayIssue | null;
  onRetry: () => void;
  busy?: boolean;
}) {
  if (!issue) return null;
  return (
    <div className="grid gap-2">
      <Notice tone="bad" icon={RiErrorWarningLine} title="The payment couldn't be started">
        {issue.message}
      </Notice>
      {canRetrySamePayment(issue) ? (
        <AppButton variant="outline" loading={busy} loadingText="Trying again..." onClick={onRetry}>
          Try again
        </AppButton>
      ) : null}
    </div>
  );
}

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
  successText,
  onContinue,
  onRetry,
  onCheckAgain,
  busy,
}: {
  payment: PayLinkPayment | undefined;
  confirming: boolean;
  error?: PayIssue | null;
  payee?: string | null;
  /** Overrides the success sentence, e.g. for trust funding. */
  successText?: (amount: string) => string;
  onContinue: () => void;
  onRetry: () => void;
  onCheckAgain: () => void;
  busy?: boolean;
}) {
  if (confirming && !payment) {
    return <Notice tone="wait" icon={RiLoader4Line} title="Checking your payment…" />;
  }
  if (!payment && error?.errorCode === "PAYMENT_NOT_FOUND") {
    // The reference doesn't match a payment of ours: nothing was recorded.
    return (
      <div className="grid gap-3">
        <Notice tone="bad" icon={RiErrorWarningLine} title="We couldn't find that payment">
          {error.message}
        </Notice>
        <AppButton loading={busy} loadingText="Taking you to payment..." onClick={onContinue}>
          Start payment
        </AppButton>
      </div>
    );
  }
  if (!payment) {
    return error ? (
      <div className="grid gap-3">
        <Notice tone="bad" icon={RiErrorWarningLine} title="We couldn't check your payment">
          {/[.!?]$/.test(error.message.trim()) ? error.message.trim() : `${error.message.trim()}.`} If you completed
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
          {successText
            ? successText(amount)
            : `${amount} was paid to ${payee ?? "your law firm"}. A receipt will be on its way.`}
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
      // PROCESSING or REVIEW. The backend also reports PROCESSING for a checkout that was
      // opened but never paid, so don't claim the money arrived: offer both ways forward.
      // Continuing reuses the same payment key, so it reopens the same checkout.
      return (
        <div className="grid gap-3">
          <Notice tone="wait" icon={RiTimeLine} title="We haven't confirmed a payment yet">
            If you completed payment, it can take a few minutes to confirm. Please don&apos;t
            pay again. If you didn&apos;t finish, you can continue where you left off.
          </Notice>
          <div className="grid gap-2 sm:grid-cols-2">
            <AppButton variant="outline" loading={busy} loadingText="Checking..." onClick={onCheckAgain}>
              Check again
            </AppButton>
            <AppButton loading={busy} loadingText="Taking you to payment..." onClick={onContinue}>
              Continue to payment
            </AppButton>
          </div>
        </div>
      );
  }
}
