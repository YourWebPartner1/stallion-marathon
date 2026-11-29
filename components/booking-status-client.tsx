"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

/** While a payment is still being processed: re-check every few seconds, for up to three minutes. */
export function AutoRefresh({ every = 4 }: { every?: number }) {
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
    <button type="button" onClick={() => setLeft(Math.round(180 / every))} className="label cursor-pointer border border-ink/40 bg-transparent px-5 py-3 text-[0.8rem] text-ink hover:bg-ink hover:text-navy">
      Check again
    </button>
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
    } catch {}
  }, []);
  return null;
}
