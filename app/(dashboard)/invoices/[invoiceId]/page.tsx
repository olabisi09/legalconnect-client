import { Suspense } from "react";
import { generateMeta } from "@/lib/utils";
import { InvoiceDetail, InvoiceDetailSkeleton } from "./invoice-detail";

export const metadata = generateMeta({
  title: "Invoice",
  description: "An invoice from your law firm.",
});

export default function InvoicePage({ params }: PageProps<"/invoices/[invoiceId]">) {
  // params and the provider's return reference are request-time data: resolve inside Suspense.
  return (
    <Suspense fallback={<InvoiceDetailSkeleton />}>
      <InvoiceDetail params={params} />
    </Suspense>
  );
}
