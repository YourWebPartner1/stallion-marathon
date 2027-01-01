import type { Metadata } from "next";
import { Seo } from "@/components/seo";
import { ContactPanel } from "@/components/contact-panel";
import { FeaturedCardView } from "@/components/featured-chapters";
import { PageHeading } from "@/components/page-heading";
import { Roll } from "@/components/roll";
import { bookHref, faqs, site, tiers, bookingChannelsText, bookWhere } from "@/lib/content";

export const metadata: Metadata = {
  alternates: { canonical: "/contact" },
  title: "Contact the Hyderabad Team",
  description: `Contact the ${site.organiser} on ${site.phoneDisplay} or at ${site.email}.`,
};

/**
 * Contact, in the reference's inner-page layout: heading with the phone number
 * in the aside, a gold-framed panel with the details, and three cards that
 * point to the right place for common questions.
 */
export default function ContactPage() {
  const questions = faqs.reduce((n, g) => n + g.items.length, 0);
  return (
    <div className="theme-light bg-navy text-ink">
      <Seo trail={[["Contact", "/contact"]]} />
      <section className="px-[max(20px,2.78vw)] pb-16 pt-[max(120px,9.44vw)]">
        <PageHeading
          title="Contact"
          statement={["Talk to the stable."]}
          aside={
            <div className="flex flex-col gap-2">
              <p className="m-0 text-base leading-[1.2] text-ink/60">Call the team</p>
              <a href={`tel:+91${site.phone}`} className="group caps text-[clamp(30px,2.5vw,56px)] leading-[0.9] max-lg:text-[clamp(32px,9vw,56px)]">
                <Roll text={site.phoneDisplay} under="text-gold" />
              </a>
              <dl className="m-0 mt-4 flex flex-col border-t border-ink/20">
                {[
                  { label: "Organiser", value: site.organiser },
                  { label: "Email", value: site.email ? <a href={`mailto:${site.email}`} className="underline underline-offset-4 hover:text-gold">{site.email}</a> : "To be announced" },
                  { label: "Bookings", value: bookingChannelsText },
                  { label: "Office address", value: site.officeAddress },
                  { label: "Office hours", value: site.officeHours },
                ].map((r) => (
                  <div key={r.label} className="flex justify-between gap-4 border-b border-ink/20 py-2 text-base leading-[1.25]">
                    <dt>{r.label}</dt>
                    <dd className="m-0 text-right text-ink/60 [overflow-wrap:anywhere]">{r.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          }
        />
      </section>

      <section aria-label="Contact details" className="max-sm:hidden px-[max(20px,2.78vw)] py-16">
        <ContactPanel />
      </section>

      {/* Office map (developer guide 4.11). */}
      <section aria-labelledby="office-map" className="px-[max(20px,2.78vw)] py-16">
        <div className="grid gap-y-6 lg:grid-cols-12 lg:gap-x-6">
          <div className="flex flex-col gap-3 lg:col-span-4">
            <h2 id="office-map" className="display m-0 text-[clamp(32px,2.83vw,54px)] leading-none tracking-[-0.02em]">
              Visit the office
            </h2>
            <p className="m-0 text-lg leading-[1.45] text-ink/75">{site.officeAddress}</p>
            <p className="m-0 text-base text-ink/60">Open {site.officeHours}</p>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(site.officeAddress)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-lg underline underline-offset-4 hover:text-gold"
            >
              Open in Google Maps
            </a>
          </div>
          <iframe
            title="Map of the Stallion Marathon office, Banjara Hills, Hyderabad"
            src={`https://www.google.com/maps?q=${encodeURIComponent(site.officeAddress)}&output=embed`}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="block aspect-[4/3] w-full border border-ink/30 sm:aspect-video lg:col-span-8"
          />
        </div>
      </section>

      <section aria-labelledby="help-title" className="px-[max(20px,2.78vw)] pb-[max(96px,8.33vw)] pt-16">
        <h2 id="help-title" className="display m-0 mb-10 border-b border-ink pb-10 text-[clamp(40px,3.99vw,76px)] leading-none tracking-[-0.02em]">
          Find it faster
        </h2>
        <div className="grid gap-px bg-[#3b1f8e] p-px lg:grid-cols-3">
          {[
            {
              label: "Questions answered",
              mark: String(questions),
              title: "Runner questions",
              meta: ["Booking, distances, medals and race day"],
              href: "/faq",
            },
            {
              label: "Schools & colleges",
              mark: "SM",
              title: "Bring Stallion to campus",
              meta: ["Register your school or college"],
              href: "/schools",
            },
            {
              label: "Distances",
              mark: String(tiers.length),
              title: "Book Now",
              meta: [`Virtual Run and Race Day, ${bookWhere}`],
              href: bookHref,
            },
          ].map((c) => (
            <article key={c.title} className="flex">
              <FeaturedCardView card={c} />
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
