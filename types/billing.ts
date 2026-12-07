import type { PagedResponse } from "./shared";
import type { PayLinkPayment } from "./pay";

// Backend: ClientBillingOverviewResponse
export interface BillingOverview {
  totalOutstanding: number;
  unpaidInvoiceCount: number;
  casesWithBalance: number;
}

/** Statuses a client can see (drafts and in-review invoices are never shown). */
export const CLIENT_INVOICE_STATUSES = [
  "SENT",
  "PARTIALLY_PAID",
  "OVERDUE",
  "PAID",
] as const;
export type ClientInvoiceStatus = (typeof CLIENT_INVOICE_STATUSES)[number] | string;

/** Invoices that still have money owed and can be paid online. */
export const PAYABLE_STATUSES = ["SENT", "PARTIALLY_PAID", "OVERDUE"];

export const INVOICE_STATUS_LABELS: Record<string, string> = {
  SENT: "Unpaid",
  PARTIALLY_PAID: "Part paid",
  OVERDUE: "Overdue",
  PAID: "Paid",
  CREDITED: "Credited",
  WRITTEN_OFF: "Written off",
  VOIDED: "Voided",
  CANCELLED: "Cancelled",
};

// Backend: ClientInvoiceSummaryResponse
export interface ClientInvoice {
  id: string;
  invoiceNumber: string;
  caseId: string;
  status: ClientInvoiceStatus;
  total: number;
  amountPaid: number;
  amountDue: number;
  currency: string | null;
  dueDate: string | null;
  createdAt: string;
}

export type ClientInvoicePage = PagedResponse<ClientInvoice>;

// Backend: ClientInvoiceLineItemResponse
export interface ClientInvoiceLine {
  entryDate: string | null;
  description: string;
  itemType: string;
  quantity: number;
  rate: number;
  amount: number;
}

// Backend: ClientInvoiceDetailResponse
export interface ClientInvoiceDetail extends ClientInvoice {
  lineItems: ClientInvoiceLine[];
  subtotal: number;
  tax: number;
  billingPeriodStart: string | null;
  billingPeriodEnd: string | null;
  notes: string | null;
  paidAt: string | null;
  sentAt: string | null;
}

export interface InvoiceListParams {
  status?: string;
  page?: number;
  size?: number;
}

// Backend: ClientTrustAccountResponse
export interface ClientTrustAccount {
  id: string;
  accountName: string;
  accountNumber: string;
  accountType: string;
  balance: number;
  currency: string | null;
}

// Backend: ClientTrustTransactionResponse
export interface ClientTrustTransaction {
  id: string;
  transactionType: string;
  amount: number;
  description: string | null;
  reference: string | null;
  balanceBefore: number;
  balanceAfter: number;
  transactionDate: string;
  createdAt: string;
}

// Backend: ClientTrustFundingRequestResponse
export interface ClientFundingRequest {
  id: string;
  caseId: string | null;
  amount: number;
  currency: string | null;
  purpose: string;
  holdCondition: string | null;
  status: "OPEN" | "PAID" | string;
  requestedAt: string;
  paidAt: string | null;
}

/** A started or confirmed payment (same shape for invoices and trust funding). */
export type ClientPayment = PayLinkPayment;
