import Link from "next/link";
import { TrackPurchase } from "@/components/analytics";
import { AutoRefresh, ClearBookingDraft, PayAgain, PrintButton, WaitTimer } from "@/components/booking-status-client";
import { btnPrimary, btnSecondary, Panel } from "@/components/booking-panel";
import { site } from "@/lib/content";
import { seatNext, seatRows, type SeatStatus } from "@/lib/seats";

// "again" fills the form in again (components/register-form.tsx).
const AGAIN = "/book/workshops?again=1#choose";

/** The booking page for workshop seats: paid, still being confirmed, not completed, or refunded. */
export function SeatBooking({ status }: { status: Exclude<SeatStatus, { state: "notfound" }> }) {
  const s = status.seat;
  const total = `₹${s.total.toLocaleString("en-IN")}`;
  const help = (
    <p className="m-0 text-base text-ink/70">
      Order {s.orderId} · Questions?{" "}
      <a href={`mailto:${site.email}?subject=${encodeURIComponent(`Order ${s.orderId}`)}`} className="underline">
        {site.email}
      </a>
    </p>
  );

  if (status.state === "pending")
    return (
      <Panel tone="neutral" label={`Booking ${s.ref}`} title="Confirming your payment…">
        <p className="m-0 max-w-2xl text-lg leading-[1.45] text-ink/80">
          Your bank or UPI app is processing <strong>{total}</strong>. This usually takes under a minute. Please keep this page open; you do not need to pay again.
        </p>
        {status.startedAt && <WaitTimer since={status.startedAt} />}
        <AutoRefresh />
        <PayAgain orderId={s.orderId} since={status.startedAt} retryHref={AGAIN} />
        {help}
      </Panel>
    );

  if (status.state === "failed")
    return (
      <Panel tone="bad" label={`Booking ${s.ref}`} title="Payment not completed">
        <p className="m-0 max-w-2xl text-lg leading-[1.45] text-ink/80">
          {status.reason} Your seats are not booked yet. If your bank shows a deduction, it is normally returned by your bank; if not, write to us with the order number below.
        </p>
        <Link href={AGAIN} className={`${btnPrimary} w-fit`}>
          Try again
        </Link>
        {help}
      </Panel>
    );

  if (status.state === "refunded")
    return (
      <Panel tone="neutral" label={`Booking ${s.ref}`} title="This booking was refunded">
        <p className="m-0 max-w-2xl text-lg leading-[1.45] text-ink/80">
          Your payment of <strong>{total}</strong> was refunded, so this booking is cancelled. The money usually reaches you within 5 to 7 working days.
        </p>
        {help}
      </Panel>
    );

  const receipt = `/booking/receipt?order=${encodeURIComponent(s.orderId)}`;
  return (
    <>
      <ClearBookingDraft />
      <Panel tone="good" label="Payment successful" title={`Your seats are booked, ${s.name.split(" ")[0]}.`}>
        <TrackPurchase orderId={s.orderId} value={s.total} runType="workshop" runners={s.people} />
        <p className="m-0 max-w-2xl text-lg leading-[1.45] text-ink/80">
          We have received <strong>{total}</strong>. {seatNext} Your receipt is on its way by email.
        </p>
        <div className="flex flex-wrap gap-3">
          <a href={`${receipt}&download=1`} className={btnPrimary}>
            Download receipt (PDF)
          </a>
          <a href={receipt} target="_blank" rel="noopener noreferrer" className={btnSecondary}>
            View receipt
          </a>
          <PrintButton />
        </div>
      </Panel>
      <dl className="m-0 mt-10 max-w-3xl border-t border-ink/20">
        {seatRows(s).map(([k, v]) => (
          <div key={k} className="grid grid-cols-[minmax(0,40%)_1fr] gap-4 border-b border-ink/15 py-3 text-base">
            <dt className="text-ink/70">{k}</dt>
            <dd className="m-0 [overflow-wrap:anywhere]">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-6">{help}</div>
    </>
  );
}
