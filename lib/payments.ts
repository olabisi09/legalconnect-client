/**
 * One key per thing being paid for this browser session, so a double click or a
 * retry never starts two checkouts. A new key only after a failed payment.
 */
export function paymentKey(scope: string, fresh = false) {
  const store = `pay-key:${scope}`;
  try {
    if (!fresh) {
      const existing = sessionStorage.getItem(store);
      if (existing) return existing;
    }
    const key = crypto.randomUUID();
    sessionStorage.setItem(store, key);
    return key;
  } catch {
    return crypto.randomUUID();
  }
}

/** Reference params a provider may send back with (Credo uses transRef). */
export const RETURN_PARAMS = ["transRef", "reference"];

/** The provider's reference in the current URL, if we've just come back from checkout. */
export function readReturnReference(search: URLSearchParams, param?: string | null) {
  for (const name of [param, ...RETURN_PARAMS]) {
    const value = name ? search.get(name) : null;
    if (value) return value;
  }
  return null;
}

/**
 * Drops the provider's return parameters so a refresh doesn't confirm twice. Credo adds
 * several (transRef, transAmount, status, errorMessage, ...), and our payment pages use
 * no query of their own, so the whole query goes.
 */
export function clearReturnReference() {
  const url = new URL(window.location.href);
  window.history.replaceState(window.history.state, "", url.pathname + url.hash);
}

/** Where the provider should send the client back to. */
export function callbackUrlFor(path: string) {
  return `${window.location.origin}${path}`;
}
