"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { clearReturnReference, readReturnReference } from "@/lib/payments";

/**
 * When the provider sends the client back here, takes its reference from the URL
 * (read once, on arrival), cleans the URL so a refresh doesn't confirm twice, and
 * hands the reference to `onReturn` once `ready`. Needs a Suspense boundary above it.
 */
export function usePaymentReturn({
  param,
  ready = true,
  extraParams = [],
  onReturn,
}: {
  param?: string | null;
  ready?: boolean;
  /** Our own params on the callback URL (e.g. which request), also cleaned up. */
  extraParams?: string[];
  onReturn: (reference: string, params: URLSearchParams) => void;
}) {
  const search = useSearchParams();
  // Snapshot on arrival: the URL is cleaned straight after.
  const [arrival] = useState(() => ({
    reference: readReturnReference(search, param),
    params: new URLSearchParams(search.toString()),
  }));
  const handled = useRef(false);
  const handle = useEffectEvent(() => {
    if (!arrival.reference) return;
    clearReturnReference(param, extraParams);
    onReturn(arrival.reference, arrival.params);
  });

  useEffect(() => {
    if (handled.current || !ready || !arrival.reference) return;
    handled.current = true;
    handle();
  }, [ready, arrival.reference]);

  return arrival.reference;
}
