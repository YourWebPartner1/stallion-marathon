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
