/**
 * Sends a browser error to the server (/api/client-error), which logs it and
 * alerts the team. Fire-and-forget; at most 5 reports per page view.
 */
let sent = 0;

export function reportClientError(message: string, extra: { digest?: string; stack?: string; source?: string } = {}) {
  if (typeof window === "undefined" || sent >= 5) return;
  sent++;
  const body = JSON.stringify({
    message: String(message).slice(0, 500),
    digest: extra.digest,
    stack: extra.stack?.slice(0, 1500),
    source: extra.source,
    // The page without its query, which can carry an order number.
    path: window.location.pathname,
  });
  try {
    if (navigator.sendBeacon?.(`/api/client-error`, new Blob([body], { type: "application/json" }))) return;
  } catch {}
  fetch("/api/client-error", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
}
