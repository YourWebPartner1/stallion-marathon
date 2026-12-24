import type { Metadata } from "next";
import Link from "next/link";
import { BookPanel } from "@/components/book-panel";
import { BookingForm } from "@/components/booking-form";
import { FactLedger } from "@/components/official-run";
import { bookingSteps, hasBookMyShow } from "@/lib/content";

export const metadata: Metadata = {
  alternates: { canonical: "/book/details" },
  title: "Your booking details",
  description: "Book the Stallion Virtual Run (1 to 7 February 2027) or Race Day at Gachibowli Stadium on 14 March 2027. Choose your distance or package and send your booking.",
};

// Short labels for the five booking steps; the sentences are the confirmed wording.
const stepLabels = ["Run", "Package", "Details", "Pay", "Confirm"];

/**
 * The booking form's page: heading, the booking form (chapter, package, details, price with
 * GST), the panel with both booking channels, the booking steps and the terms.
 */
export default function BookDetailsPage() {
  return (
    <div className="theme-light bg-navy text-ink">
      {/* Maya (5 December 2026): "the booking forms are amazing but I couldn't even find them".
          The form now comes first, under a short title, instead of two screens down. */}
      <section id="booking" aria-labelledby="booking-title" className="scroll-mt-28 px-[max(20px,2.78vw)] pb-16 pt-[116px] sm:pt-[124px]">
        <div className="mb-5 flex flex-col gap-1.5">
          <h1 id="booking-title" className="display m-0 text-[clamp(40px,4vw,68px)] leading-none tracking-[-0.02em]">
            Book your place
          </h1>
          <p className="m-0 text-lg leading-[1.4] text-ink/80">
            {process.env.NEXT_PUBLIC_CASHFREE_MODE
              ? "A few details, then pay. No account needed."
              : "A few details, then send. Our team replies with a payment link. No account needed."}
          </p>
        </div>
        <BookingForm />
      </section>

      <section aria-label="Where to book" className="px-[max(20px,2.78vw)] py-16">
        {/* Only worth showing once there is a second place to book. */}
        {hasBookMyShow && <BookPanel />}
      </section>

      <section aria-label="How booking works" className="px-[max(20px,2.78vw)] py-16">
        <FactLedger
          title="How booking works"
          aside={{ count: String(bookingSteps.length), caption: "Steps", link: { label: "Read the FAQ", href: "/faq" } }}
          rows={bookingSteps.map((s, i) => ({ label: stepLabels[i] ?? `Step ${i + 1}`, value: s }))}
        />
      </section>

      <section aria-label="Terms" className="px-[max(20px,2.78vw)] pb-[max(96px,8.33vw)] pt-16">
        <div className="grid gap-y-6 border-y border-ink py-14 lg:grid-cols-12 lg:gap-x-6">
          <p className="m-0 text-sm text-ink/60 lg:col-span-3">Before you book</p>
          <p className="display m-0 text-[clamp(22px,1.68vw,32px)] leading-[1.3] lg:col-span-7">
            By booking you accept the{" "}
            <Link href="/waiver" className="underline decoration-gold underline-offset-4 hover:text-gold">
              participant waiver
            </Link>
            ,{" "}
            <Link href="/terms" className="underline decoration-gold underline-offset-4 hover:text-gold">
              terms
            </Link>{" "}
            and{" "}
            <Link href="/refund-policy" className="underline decoration-gold underline-offset-4 hover:text-gold">
              refund policy
            </Link>
            . Tickets are non-refundable.
          </p>
        </div>
      </section>
    </div>
  );
}
