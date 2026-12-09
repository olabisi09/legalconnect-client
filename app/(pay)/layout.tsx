import type { ReactNode } from "react";
import { AppLogoLight } from "@/components/app-logo";

/** Public pay-link pages: no sign-in, just the firm's request and a way to pay it. */
export default function PayLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center bg-lc-paper px-6 py-12">
      <div className="mb-10">
        <AppLogoLight />
      </div>
      <main className="w-full max-w-md">{children}</main>
      <p className="mt-10 max-w-md text-center text-xs text-lc-slate">
        Payments are processed securely by the firm&apos;s payment provider.
        LegalConnect never sees your card details.
      </p>
    </div>
  );
}
