import { generateMeta } from "@/lib/utils";
import { InvoicesList } from "./invoices-list";

export const metadata = generateMeta({
  title: "Invoices",
  description: "Invoices from your law firm, and paying them online.",
});

export default function InvoicesPage() {
  return <InvoicesList />;
}
