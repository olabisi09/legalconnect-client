import { Suspense } from "react";
import { generateMeta } from "@/lib/utils";
import { TrustOverview, TrustSkeleton } from "./trust-overview";

export const metadata = generateMeta({
  title: "Client account",
  description: "Money your law firm holds for you, and requests to fund it.",
});

export default function TrustPage() {
  // Reads the payment provider's return reference: needs a Suspense boundary.
  return (
    <Suspense fallback={<TrustSkeleton />}>
      <TrustOverview />
    </Suspense>
  );
}
