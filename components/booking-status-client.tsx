"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

/** While a payment is still being processed: re-check every few seconds, for up to three minutes. */
export function AutoRefresh({ every = 4, pending = true }: { every?: number; pending?: boolean }) {
  const router = useRouter();
  const [left, setLeft] = useState(Math.round(180 / every));
  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => {
      setLeft((n) => n - 1);
      router.refresh();
    }, every * 1000);
    return () => clearTimeout(t);
  }, [left, every, router]);
  return left > 0 ? (
    <p className="m-0 text-sm text-ink/60" aria-live="polite">
      Checking again automatically…
    </p>
  ) : (
    <div className="flex flex-col items-start gap-4">
      {/* After three minutes: tell the runner what happens next, so nobody pays twice or panics. */}
      {pending && (
      <p className="m-0 max-w-2xl border-l-2 border-gold pl-4 text-base leading-[1.5] text-ink/80" aria-live="polite">
        This is taking longer than usual. Your bank or UPI app is still confirming it, and you do not need to pay again. You can
        close this page: if the payment goes through, your booking is confirmed automatically and we email you the receipt. If it
        does not, your bank returns the money. Keep the order number below in case you need to contact us.
      </p>
      )}
      <button type="button" onClick={() => setLeft(Math.round(180 / every))} className="label cursor-pointer border border-ink/40 bg-transparent px-5 py-3 text-[0.8rem] text-ink hover:bg-ink hover:text-navy">
        Check again
      </button>
    </div>
  );
}

/**
 * "Money not taken? Pay again": for a runner whose payment is stuck pending but whose bank shows no
 * deduction. Cancels the old order at Cashfree first (so it cannot charge them later), then goes
 * back to the booking form, which still has their details.
 */
export function PayAgain({ orderId, retryHref, since }: { orderId: string; retryHref: string; since?: string }) {
  const router = useRouter();
  // Shown only after 2 minutes: a UPI request often still waits for approval in the app before that,
  // and cancelling then could leave the runner approving the old one.
  const start = since ? Date.parse(since) : NaN;
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const wait = Number.isFinite(start) ? Math.max(0, start + 120_000 - Date.now()) : 120_000;
    const t = setTimeout(() => setReady(true), wait);
    return () => clearTimeout(t);
  }, [start]);
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function go() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/payments/cancel", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId }) });
      const out = (await res.json().catch(() => ({}))) as { cancelled?: boolean; paid?: boolean; error?: string };
      if (out.paid) {
        // It went through after all: show the confirmation instead.
        router.refresh();
        return;
      }
      if (!res.ok || !out.cancelled) throw new Error(out.error ?? "We could not cancel this payment just now.");
      try {
        sessionStorage.removeItem("sm-pending-payment");
      } catch {}
      window.location.href = retryHref;
    } catch (err) {
      setBusy(false);
      setError(err instanceof Error ? err.message : "We could not cancel this payment just now.");
    }
  }
  if (!ready) return null;
  return (
    <div className="flex max-w-2xl flex-col gap-3 border border-ink/20 p-5">
      <p className="m-0 text-base font-semibold text-ink">Money not taken from your account?</p>
      <p className="m-0 text-sm leading-[1.5] text-ink/70">
        If your bank or UPI app shows no deduction, you can cancel this payment and pay again. If money was taken, please wait: your
        booking confirms by itself.
      </p>
      <label className="flex items-start gap-3 text-sm leading-[1.4] text-ink">
        <input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[#3b1f8e]" />
        I checked my bank or UPI app: no money was taken for this payment.
      </label>
      <button
        type="button"
        onClick={go}
        disabled={!sure || busy}
        className="label w-fit cursor-pointer border-0 bg-[#3b1f8e] px-5 py-3 text-[0.8rem] text-[#f8f3fe] hover:bg-[#1e1146] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy ? "Cancelling…" : "Cancel this payment and pay again"}
      </button>
      {error && (
        <p role="alert" className="m-0 text-sm text-[#8a1c1c]">
          {error}
        </p>
      )}
    </div>
  );
}

/** "Payment started at 8:10 pm · waiting 5 min 12 s", counting up every second while a payment is pending. */
export function WaitTimer({ since }: { since: string }) {
  const start = Date.parse(since);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);
  if (!Number.isFinite(start)) return null;
  const at = new Date(start).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit", hour12: true });
  const secs = now === null ? null : Math.max(0, Math.floor((now - start) / 1000));
  const waited = secs === null ? "" : secs < 60 ? `${secs} s` : `${Math.floor(secs / 60)} min ${String(secs % 60).padStart(2, "0")} s`;
  return (
    <p className="m-0 text-base text-ink/70 tabular-nums">
      Payment started at <strong>{at}</strong>
      {waited && <> · waiting {waited}</>}
    </p>
  );
}

/** Opens the browser's print dialog for the confirmation page. */
export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="label cursor-pointer border border-ink/40 bg-transparent px-6 py-4 text-[0.8rem] text-ink transition-colors hover:bg-ink hover:text-navy print:hidden"
    >
      Print
    </button>
  );
}

/** A payment that did not go through is settled: forget it, but keep the saved form for "Try again". */
export function ForgetPayment() {
  useEffect(() => {
    try {
      sessionStorage.removeItem("sm-pending-payment");
    } catch {}
  }, []);
  return null;
}

/** A paid booking is finished: forget the open payment and the saved form for this tab. */
export function ClearBookingDraft() {
  useEffect(() => {
    try {
      sessionStorage.removeItem("sm-pending-payment");
      sessionStorage.removeItem("sm-booking-draft");
      sessionStorage.removeItem("sm-seat-draft");
      sessionStorage.removeItem("sm-seat-back");
    } catch {}
  }, []);
  return null;
}
