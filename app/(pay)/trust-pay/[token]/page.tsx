"use client";

import { Suspense } from "react";
import { PayLink } from "../../_components/pay-link";

/** Public page a trust funding email's pay link opens: {baseUrl}/trust-pay/{token}. */
export default function TrustPayPage() {
  return (
    <Suspense fallback={null}>
      <PayLink kind="trust" />
    </Suspense>
  );
}
