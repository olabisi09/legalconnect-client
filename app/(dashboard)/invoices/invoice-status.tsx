import { StatusBadge } from "@/components/status-badge";
import { INVOICE_STATUS_LABELS } from "@/types/billing";

/** Client-friendly invoice status ("SENT" reads as "Unpaid"), coloured like other badges. */
export function InvoiceStatus({ status }: { status: string }) {
  const tone = status === "PAID" ? "COMPLETED" : status === "OVERDUE" ? "OVERDUE" : "NEUTRAL";
  return <StatusBadge value={tone} label={INVOICE_STATUS_LABELS[status] ?? status.replaceAll("_", " ")} />;
}
