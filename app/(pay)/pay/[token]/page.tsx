"use client";

import { Suspense } from "react";
import { PayLink } from "../../_components/pay-link";

/** Public page an invoice email's pay link opens: {baseUrl}/pay/{token}. */
export default function InvoicePayPage() {
  // useSearchParams (the provider's return reference) needs a Suspense boundary.
  return (
    <Suspense fallback={null}>
      <PayLink kind="invoice" />
    </Suspense>
  );
}
