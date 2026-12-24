import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { CheckinForm } from "@/components/checkin-form";
import { validCheckinToken } from "@/lib/checkin";
import { checkOrder } from "@/lib/confirm-booking";
import { site } from "@/lib/content";
import { priceOf } from "@/lib/packages";
import { extraCount } from "@/lib/package-logic";
import { loadGroup } from "@/lib/store";

export const metadata: Metadata = {
  title: "Complete your details",
  // Personal booking links: never in search results.
  robots: { index: false, follow: false },
};

/**
 * "Complete your details" after a quick booking (Maya, 6 December 2026). Opened
 * from the confirmation page or the confirmation email; the link is signed, so
 * only that booking's runner can fill it.
 */
export default function CheckinPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <div className="theme-light bg-navy text-ink">
      <section className="px-[max(20px,2.78vw)] pb-[max(96px,8.33vw)] pt-[clamp(128px,10vw,160px)]">
        <div className="mx-auto max-w-4xl">
          <Suspense fallback={<p className="m-0 text-lg">Loading your booking…</p>}>
            {searchParams.then((q) => (
              <Checkin order={String(q.order ?? "")} token={String(q.t ?? "")} />
            ))}
          </Suspense>
        </div>
      </section>
    </div>
  );
}

async function Checkin({ order, token }: { order: string; token: string }) {
  await connection();
  const help = (
    <p className="m-0 text-base text-ink/70">
      Need help? WhatsApp {site.whatsappDisplay} or email{" "}
      <a href={`mailto:${site.email}`} className="underline underline-offset-4">
        {site.email}
      </a>
      .
    </p>
  );
  if (!order || !validCheckinToken(order, token))
    return (
      <div className="flex flex-col gap-4">
        <h1 className="display m-0 text-[clamp(36px,3.6vw,64px)] leading-none">This link doesn&rsquo;t work</h1>
        <p className="m-0 text-lg">Please open the &ldquo;Complete your details&rdquo; link from your booking confirmation email.</p>
        {help}
      </div>
    );
  const stored = await loadGroup(order);
  const first = stored?.runners[0];
  const pkg = first ? priceOf(first.pkgId)?.pkg : null;
  const { paid } = await checkOrder(order).catch(() => ({ paid: false }));
  if (!stored || !first || !pkg || !paid)
    return (
      <div className="flex flex-col gap-4">
        <h1 className="display m-0 text-[clamp(36px,3.6vw,64px)] leading-none">We couldn&rsquo;t find a paid booking</h1>
        <p className="m-0 text-lg">If you&rsquo;ve just paid, wait a minute and open the link again.</p>
        {help}
      </div>
    );
  const bookingHref = `/booking?order=${encodeURIComponent(order)}`;
  if (stored.detailsAt)
    return (
      <div className="flex flex-col gap-5">
        <h1 className="display m-0 text-[clamp(36px,3.6vw,64px)] leading-none">Your details are in</h1>
        <p className="m-0 text-lg">
          Thank you, {first.name}. We already have your details for <strong>{pkg.name}</strong>. To change anything, message us and quote your booking number.
        </p>
        <Link href={bookingHref} className="cta flex min-h-12 w-fit items-center bg-[#f2b705] px-6 py-3 text-[1.05rem] text-[#1e1146]">
          See your booking
        </Link>
        {help}
      </div>
    );
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3 border-b border-ink pb-8">
        <p className="label m-0 text-gold">Booking {order.replace(/-[0-9a-f]{6}$/, "")} · {pkg.name}</p>
        <h1 className="display m-0 text-[clamp(36px,3.6vw,64px)] leading-none">Complete your details</h1>
        <p className="m-0 max-w-2xl text-lg leading-[1.45] text-ink/80">
          Your place is booked{pkg.kid ? ` for ${first.name}` : `, ${first.name}`}. A few more details and you&rsquo;re all set. It takes about 2 minutes.
        </p>
      </div>
      <CheckinForm order={order} token={token} pkgId={pkg.id} runner={first.name} addOn={extraCount(pkg, first.addOn)} workshops={first.workshops} tshirt={first.tshirt ?? ""} bookingHref={bookingHref} />
      {help}
    </div>
  );
}
