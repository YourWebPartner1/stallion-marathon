import { TrackPurchase } from "@/components/analytics";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { checkinToken } from "@/lib/checkin";
import { AutoRefresh, ClearBookingDraft, ForgetPayment, PayAgain, PrintButton, WaitTimer } from "@/components/booking-status-client";
import { bookingStatus, recordPaid, type BookingStatus } from "@/lib/confirm-booking";
import { site, venue, virtualSubmitHow, virtualWinnersLine } from "@/lib/content";
import { extraBits, extraRows } from "@/lib/booking-email";
import { orderRefunded } from "@/lib/store";
import { ShareRun } from "@/components/share-run";

export const metadata: Metadata = {
  title: "Your booking",
  robots: { index: false, follow: false },
};

const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const maskEmail = (e: string) => e.replace(/^(.)(.*)(@.*)$/, (_, a: string, b: string, c: string) => `${a}${"•".repeat(Math.min(b.length, 6))}${c}`);
const btnPrimary =
  "label inline-flex items-center justify-center bg-[#f2b705] px-6 py-4 text-[0.8rem] font-bold text-[#1e1146] no-underline transition-colors hover:bg-[#3b1f8e] hover:text-[#f8f3fe] print:hidden";
const btnSecondary =
  "label inline-flex items-center justify-center border border-ink/40 px-6 py-4 text-[0.8rem] text-ink no-underline transition-colors hover:bg-ink hover:text-navy print:hidden";

/**
 * The booking status page, /booking?order=<order>: where every payment ends. It asks
 * Cashfree on the server (never the browser) and shows the booking as paid,
 * still processing (re-checks itself), or not completed (with try again).
 */
export default function BookingPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <div className="theme-light bg-navy text-ink">
      <section className="px-[max(20px,2.78vw)] pb-[max(96px,8.33vw)] pt-[max(120px,9.44vw)]">
        <div className="mx-auto max-w-5xl">
          <Suspense fallback={<Checking />}>{searchParams.then((q) => <Status orderId={String(q.order ?? "")} />)}</Suspense>
        </div>
      </section>
    </div>
  );
}

function Checking() {
  return (
    <Panel tone="neutral" label="Payment" title="Checking your payment…">
      <p className="m-0 text-lg text-ink/70">One moment while we confirm with the payment provider.</p>
    </Panel>
  );
}

async function Status({ orderId }: { orderId: string }) {
  // Rendered fresh on every visit (it asks Cashfree and reads the clock), never prerendered.
  await connection();
  let status: BookingStatus;
  try {
    status = await bookingStatus(orderId);
  } catch {
    return (
      <Panel tone="neutral" label="Payment" title="We could not check your payment just now">
        <p className="m-0 text-lg leading-[1.45] text-ink/80">
          The payment service did not answer. Please reload this page in a minute. If money was taken, your booking is safe: write to{" "}
          <a href={`mailto:${site.email}`} className="underline">
            {site.email}
          </a>{" "}
          quoting order <strong>{orderId}</strong>.
        </p>
        <AutoRefresh every={10} pending={false} />
      </Panel>
    );
  }

  if (status.state === "notfound") {
    return (
      <Panel tone="neutral" label="Booking" title="We could not find this booking">
        <p className="m-0 text-lg leading-[1.45] text-ink/80">Check the link in your email, or start a new booking.</p>
        <div className="flex flex-wrap gap-3">
          <Link href="/book/details#booking" className={btnPrimary}>
            Book your place
          </Link>
        </div>
      </Panel>
    );
  }

  if (status.state === "pending") {
    return (
      <Panel tone="neutral" label={`Booking ${status.ref}`} title="Confirming your payment…">
        <p className="m-0 max-w-2xl text-lg leading-[1.45] text-ink/80">
          Your payment of <strong>{rupees(status.total)}</strong>
          {status.pkg ? (
            <>
              {" "}
              for <strong>{status.runners && status.runners > 1 ? `${status.runners} runners` : status.pkg.name}</strong>
            </>
          ) : null}{" "}
          is being processed by your bank or UPI app. This usually takes under a minute. Please keep this page open; you do not need to pay again.
        </p>
        {status.startedAt && <WaitTimer since={status.startedAt} />}
        <AutoRefresh />
        <PayAgain orderId={status.orderId} since={status.startedAt} retryHref={status.pkg ? `/book/details?pkg=${status.pkg.id}#booking` : "/book/details#booking"} />
        <p className="m-0 text-sm text-ink/60">Order {status.orderId}</p>
      </Panel>
    );
  }

  if (status.state === "failed") {
    const retry = status.pkg ? `/book/details?pkg=${status.pkg.id}#booking` : "/book/details#booking";
    const later = `https://wa.me/91${site.whatsapp}?text=${encodeURIComponent(
      `Stallion Marathon: I tried to pay for booking ${status.ref}${status.pkg ? ` (${status.runners ? `${status.runners} runners` : status.pkg.name}, ${rupees(status.total)})` : ""} but it did not go through. Please help me complete it.`,
    )}`;
    return (
      <Panel tone="bad" label={`Booking ${status.ref}`} title="Payment not completed">
        <ForgetPayment />
        <p className="m-0 max-w-2xl text-lg leading-[1.45] text-ink/80">
          {status.reason} Your booking has not been made yet. If your bank shows a deduction for this attempt, it is normally reversed by your bank; if it is not, write to us and quote the order number below.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href={retry} className={btnPrimary}>
            Try again
          </Link>
          <a href={later} target="_blank" rel="noopener noreferrer" className={btnSecondary}>
            Ask us on WhatsApp
          </a>
        </div>
        <p className="m-0 text-sm text-ink/60">
          Order {status.orderId} · Questions?{" "}
          <a href={`mailto:${site.email}?subject=${encodeURIComponent(`Order ${status.orderId}`)}`} className="underline">
            {site.email}
          </a>
        </p>
      </Panel>
    );
  }

  const b = status.booking;
  if (await orderRefunded(b.orderId)) {
    return (
      <Panel tone="neutral" label={`Booking ${b.ref}`} title="This booking was refunded">
        <p className="m-0 max-w-2xl text-lg leading-[1.45] text-ink/80">
          The payment of <strong>{rupees(b.total)}</strong> for {b.pkg.name} was refunded, so this booking is cancelled. The money goes back to the
          account or card you paid from, usually within 5 to 7 working days.
        </p>
        <p className="m-0 text-sm text-ink/60">
          Order {b.orderId} · Questions?{" "}
          <a href={`mailto:${site.email}?subject=${encodeURIComponent(`Refund for order ${b.orderId}`)}`} className="underline">
            {site.email}
          </a>
        </p>
      </Panel>
    );
  }
  // Make sure the admin list has it, even if Cashfree's notice has not arrived yet (saving twice is harmless).
  await recordPaid(b);
  const first = (b.runner.split(" ")[0] || "runner").trim();
  const receipt = `/booking/receipt?order=${encodeURIComponent(b.orderId)}`;
  const whatsapp = `https://wa.me/91${site.whatsapp}?text=${encodeURIComponent(`Stallion Marathon: PAID booking ${b.ref} (order ${b.orderId}), ${b.pkg.name}, ${rupees(b.total)}.`)}`;
  const rows: [string, ReactNode][] = [
    ["Booking number", <strong key="r">{b.ref}</strong>],
    ...(b.bib ? ([["BIB number", <strong key="bib">{b.bib}</strong>]] as [string, ReactNode][]) : []),
    ...(b.runners?.length
      ? ([
          ...b.runners.map((r, i) => [`Runner ${i + 1}`, [`${r.name} · ${r.pkg.name} · ${rupees(r.price)}${r.tshirt ? ` · T-shirt ${r.tshirt}` : ""}${r.bib ? ` · BIB ${r.bib}` : ""}`, ...extraBits(r)].join(" · ")]),
          ["Booked by", b.guardian || b.runner],
        ] as [string, ReactNode][])
      : ([
          ["Runner", b.guardian ? `${b.runner} (parent or guardian: ${b.guardian})` : b.runner],
          ["Package", `${b.pkg.name} · ${b.pkg.detail}`],
          ...extraRows(b.extras),
        ] as [string, ReactNode][])),
    ["Chapter", b.pkg.chapter === "virtual" ? "Virtual Run · 1 to 7 February 2027 · anywhere in India" : `Race Day · ${venue.date} · ${venue.name}, Hyderabad`],
    [b.runners?.length ? "Packages" : "Package price", rupees(b.total - b.gst + (b.coupon?.amount ?? 0) - (b.addOns ?? 0))],
    ...(b.addOns ? ([["Extra workshops", rupees(b.addOns)]] as [string, ReactNode][]) : []),
    ...(b.coupon ? ([[`Discount (${b.coupon.code})`, `- ${rupees(b.coupon.amount)}`]] as [string, ReactNode][]) : []),
    ["GST (18%)", rupees(b.gst)],
    ["Total paid", <strong key="t">{rupees(b.total)}</strong>],
    ...(b.gstin ? ([["Company and GSTIN", b.gstin]] as [string, ReactNode][]) : []),
    ["Paid on", b.paidAt],
    ["Payment method", b.method],
    ["Payment ID", b.paymentId],
    ["Order ID", b.orderId],
  ];
  const race = b.pkg.chapter !== "virtual";
  const next =
    b.pkg.chapter === "virtual"
      ? [
          "Run your distance any day between 1 and 7 February 2027, anywhere you like.",
          virtualSubmitHow,
          virtualWinnersLine,
          "Your medal and goodie bag are shipped to the address you gave us.",
        ]
      : [
          `Race day is ${venue.date} at ${venue.fullName}.`,
          "BIB collection, start times and route details will be shared with you before race day.",
          ...(b.pkg.address ? ["Your BIB is delivered to the address you gave us."] : []),
        ];

  return (
    <>
      <ClearBookingDraft />
      <Panel tone="good" label="Payment successful" title={`You're in, ${first}. The stallion is waiting.`}>
        <TrackPurchase orderId={b.orderId} value={b.total} runType={b.pkg.chapter === "virtual" ? "virtual" : "race_day"} runners={b.runners?.length || 1} />
        <p className="m-0 max-w-2xl text-lg leading-[1.45] text-ink/80">
          Your booking is confirmed and we have received <strong>{rupees(b.total)}</strong>.
          {b.email ? (
            <>
              {" "}
              A confirmation with your receipt is on its way to <strong>{maskEmail(b.email)}</strong>.
            </>
          ) : null}
        </p>
        {b.detailsDue && (
          // Quick booking (6 December 2026): the rest of the runner's details, right after paying.
          <div className="flex flex-col gap-3 border-2 border-[#3b1f8e] bg-[#f2b705]/25 p-5 sm:p-6">
            <p className="m-0 text-lg font-bold leading-snug">One more step: complete your details</p>
            <p className="m-0 text-base leading-[1.45] text-ink/80">
              We need {b.pkg.kid ? "your child's" : "your"} date of birth, T-shirt size and an emergency contact
              {b.pkg.address ? ", plus the delivery address" : ""}. It takes about 2 minutes. The link is also in your email.
            </p>
            <a
              href={`/check-in?order=${encodeURIComponent(b.orderId)}&t=${checkinToken(b.orderId)}`}
              className="cta flex min-h-12 w-full items-center justify-center bg-[#f2b705] px-6 py-3 text-[1.1rem] text-[#1e1146] hover:bg-[#3b1f8e] hover:text-[#f8f3fe] sm:w-fit"
            >
              Complete your details
            </a>
          </div>
        )}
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

      <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:gap-x-8">
        <div className="lg:col-span-7">
          <h2 className="label m-0 mb-3 text-gold">Booking and payment</h2>
          <dl className="m-0 border-t border-ink/20">
            {rows.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[minmax(0,40%)_1fr] gap-4 border-b border-ink/15 py-3 text-base">
                <dt className="text-ink/60">{k}</dt>
                <dd className="m-0 [overflow-wrap:anywhere]">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="lg:col-span-5">
          <h2 className="label m-0 mb-3 text-gold">What happens next</h2>
          <ol className="m-0 flex list-decimal flex-col gap-3 pl-5 text-base leading-[1.45] text-ink/80">
            {next.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          <a
            href={`/calendar?run=${race ? "race" : "virtual"}`}
            className={`${btnSecondary} mt-6`}
          >
            Add to my calendar
          </a>

          {/* Share card (developer guide 4.13). */}
          <div className="mt-10 flex flex-col gap-4 border-t border-ink/20 pt-6 print:hidden">
            <h2 className="label m-0 text-gold">Tell your friends</h2>
            {/* eslint-disable-next-line @next/next/no-img-element -- a generated picture, served as is */}
            <img
              src={`/share-card?run=${race ? "race" : "virtual"}`}
              alt="Share card: I'm running for the stallion"
              width={1080}
              height={1080}
              loading="lazy"
              className="h-auto w-full max-w-sm"
            />
            <div className="flex flex-wrap gap-3">
              <ShareRun race={race} />
              <a href={`/share-card?run=${race ? "race" : "virtual"}&download=1`} className={btnSecondary}>
                Download the card
              </a>
            </div>
          </div>
          <div className="mt-8 flex flex-col gap-3 text-base print:hidden">
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
              Message our team on WhatsApp
            </a>
            <a href={`mailto:${site.email}?subject=${encodeURIComponent(`Booking ${b.ref}`)}`} className="underline underline-offset-4">
              Questions? {site.email}
            </a>
            <Link href="/my-run" className="underline underline-offset-4">
              My Run: all your bookings{race ? "" : ", your result and certificate"}
            </Link>
            <Link href="/" className="underline underline-offset-4">
              Back to the home page
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}

function Panel({ tone, label, title, children }: { tone: "good" | "bad" | "neutral"; label: string; title: string; children: ReactNode }) {
  const mark = tone === "good" ? "✓" : tone === "bad" ? "!" : "…";
  const markClass = tone === "good" ? "bg-[#f2b705] text-[#1e1146]" : tone === "bad" ? "bg-[#b42318] text-white" : "bg-[#3b1f8e] text-[#f8f3fe]";
  return (
    <div role="status" className="flex flex-col gap-6 border-t border-ink/25 pt-8">
      <div className="flex items-center gap-4">
        <span aria-hidden="true" className={`grid size-12 shrink-0 place-items-center rounded-full text-2xl font-bold ${markClass}`}>
          {mark}
        </span>
        <p className="label m-0 text-gold">{label}</p>
      </div>
      <h1 className="display m-0 text-[clamp(34px,3.4vw,64px)] leading-[1.05]">{title}</h1>
      {children}
    </div>
  );
}
