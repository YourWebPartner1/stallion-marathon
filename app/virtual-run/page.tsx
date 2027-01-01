import type { Metadata } from "next";
import { Seo } from "@/components/seo";
import { jsonLd, virtualRunEvent } from "@/lib/structured-data";
import { CountLedger, PageHeading } from "@/components/page-heading";
import { FactLedger } from "@/components/official-run";
import { DistanceChart, PackageGrid, RunnerPanel, StepsLedger } from "@/components/virtual-run";
import { fromPrice, priceNote, tiers, virtualRules } from "@/lib/content";
import { PhonePackages } from "@/components/package-cards";
import { PriceStrip } from "@/components/price-strip";

export const metadata: Metadata = {
  alternates: { canonical: "/virtual-run" },
  title: { absolute: "Virtual Run India, 1–7 February 2027 | Stallion Marathon" },
  description: `Run 5 to 50 km anywhere in India, 1 to 7 February 2027, and record it on your running app. Medal and goodie bag delivered home. From ${fromPrice.virtual}.`,
};

/**
 * Virtual Run, in the reference's inner-page layout: heading with a distance
 * ledger and a one-bar-per-package chart, a gold-framed panel for the dates
 * and what every runner gets, the packages grid, then how it works.
 */
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export default function VirtualRunPage() {
  return (
    <div className="theme-light bg-navy text-ink">
      <Seo trail={[["Virtual Run", "/virtual-run"]]} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(virtualRunEvent) }} />
      <section className="flex flex-col gap-16 px-[max(20px,2.78vw)] pb-16 pt-[max(120px,9.44vw)]">
        <PageHeading
          title="Virtual Run"
          label="Stallion Virtual Run: 1 to 7 February 2027"
          statement={["Run your own race.", "From wherever you are."]}
          aside={
            <CountLedger
              phoneRows={false}
              count={String(tiers.length)}
              caption="distances, 5 km to 50 km"
              rows={tiers.map((t) => ({ label: t.name, value: `${t.km} km` }))}
            />
          }
        />
        <PhonePackages run="virtual" title="Book your Virtual Run" note={priceNote} />
        <div className="max-sm:hidden">
        <PriceStrip
          title="Virtual Run prices at a glance"
          items={tiers.map((t) => ({
            label: t.km === 50 ? "50 km · 2 days" : t.distance,
            sub: t.name,
            price: inr(t.price),
            href: `/book/details?pkg=v-${t.km}#booking`,
          }))}
        />
        </div>
        {/* Intro copy, word for word from the content document. */}
        <div className="grid gap-y-6 border-y border-ink py-14 lg:grid-cols-12 lg:gap-x-6">
          <p className="m-0 text-sm text-ink/60 lg:col-span-3">1 to 7 February 2027</p>
          <p className="display m-0 text-[clamp(24px,1.89vw,36px)] leading-[1.25] lg:col-span-7">
            Between 1 and 7 February 2027, run your chosen distance, anywhere, at your own pace.
            Every runner receives a finisher&rsquo;s medal and a goodie bag at home. Winners take home
            recognition, a trophy and a premium ticket to the official Stallion Marathon on 14 March 2027.
          </p>
        </div>
        <div className="max-sm:hidden">
          <DistanceChart />
        </div>
      </section>

      <section aria-label="Dates and what every runner gets" className="px-[max(20px,2.78vw)] py-16">
        <RunnerPanel />
      </section>

      <section id="packages" aria-labelledby="packages-title" className="scroll-mt-32 px-[max(20px,2.78vw)] py-16">
        <div className="mb-10 grid gap-y-4 border-b border-ink pb-10 max-sm:hidden lg:grid-cols-12 lg:gap-x-6">
          <h2 id="packages-title" className="display m-0 text-[clamp(40px,3.99vw,76px)] leading-none tracking-[-0.02em] lg:col-span-7">
            Find your gait
          </h2>
          <p className="m-0 self-end text-base leading-[1.3] text-ink/60 lg:col-span-5 lg:col-start-8 lg:text-right">
            Every runner has a pace. Find yours. Every package includes a finisher&rsquo;s medal and a goodie bag shipped to your home.
            {priceNote && <> {priceNote}</>}
          </p>
        </div>
        <PackageGrid />
      </section>

      <section aria-label="How it works" className="px-[max(20px,2.78vw)] py-16">
        <StepsLedger />
      </section>

      {/* The five rules the content document lists (item #22): proof, one go, winners, delivery, refunds. */}
      <section aria-label="Rules" className="px-[max(20px,2.78vw)] pb-[max(96px,8.33vw)] pt-16">
        <FactLedger
          title="The rules"
          aside={{
            count: String(virtualRules.length),
            caption: "Rules for the Virtual Run",
            link: { label: "Refund policy", href: "/refund-policy" },
          }}
          rows={virtualRules}
        />
      </section>
    </div>
  );
}
