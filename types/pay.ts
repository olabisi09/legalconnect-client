/** What a pay link shows. Backend: PayLinkInvoiceResponse / PayLinkTrustFundingResponse. */
export interface PayLinkView {
  firmName: string | null;
  recipientName: string | null;
  /** Invoices */
  invoiceNumber?: string | null;
  total?: number | null;
  amountPaid?: number | null;
  amountDue?: number | null;
  dueDate?: string | null;
  sentAt?: string | null;
  /** Trust funding */
  purpose?: string | null;
  amount?: number | null;
  holdCondition?: string | null;
  requestedAt?: string | null;
  paidAt?: string | null;
  currency: string | null;
  status: string;
  linkExpiresAt: string | null;
  /** ACTIVE, EXPIRED or REPLACED (a newer link was sent). */
  linkStatus: "ACTIVE" | "EXPIRED" | "REPLACED" | string;
  payable: boolean;
  portalAvailable: boolean;
  provider: string | null;
  /** The query parameter the provider puts its transaction reference in on the way back. */
  callbackReferenceParam: string | null;
}

/** Backend PaymentStatus. */
export type PaymentStatus = "PENDING" | "PROCESSING" | "SUCCESSFUL" | "FAILED" | "REVIEW";

export interface PayLinkPayment {
  paymentId: string | null;
  status: PaymentStatus | string;
  checkoutUrl: string | null;
  amount: number | null;
  currency: string | null;
  errorMessage: string | null;
}

export type PayLinkKind = "invoice" | "trust";
