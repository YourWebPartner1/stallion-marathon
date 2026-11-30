import type { Metadata } from "next";
import Link from "next/link";
import { Accordion } from "@/components/accordion";
import { NotYou } from "@/components/audience";
import { ButtonLink } from "@/components/button-link";
import { CountLedger, PageHeading } from "@/components/page-heading";
import { Chapters } from "@/components/runner-sections";
import { Roll } from "@/components/roll";
import { TeaserBand } from "@/components/teaser-band";
import { bookHref, everyRunnerGets, faqs, priceNote, venue, workshopCount } from "@/lib/content";

export const metadata: Metadata = {
  alternates: { canonical: "/runners" },
  title: { absolute: "For Runners: Virtual Run and Race Day 2027 | Stallion Marathon" },
  description:
    "Everything a runner needs: the 19–26 January virtual run, race day on 14 March 2027 at Gachibowli Stadium, distances, fees, what's included and FAQs.",
};

// Only the runner questions; company, school and volunteer answers live on their own pages.
const runnerFaqs = faqs.filter((g) => ["General", "Virtual Run", "Official Run", "Money"].includes(g.group));

const raceDayIncluded = [
  { label: "Every race tier", value: "BIB ticket, T-shirt, breakfast and refreshments" },
  { label: "Standard and Premium", value: "Timed run, finisher's medal, finisher certificate, goodie bag and a workshop" },
  { label: "Premium", value: "Also BIB delivered home, a general health check-up and a metal-engraved bottle" },
  { label: "Stud (kids under 12)", value: "1, 2 or 3 km fun run for the little ones" },
];

/**
 * Runners (Maya's change brief, 30 November 2026): race categories, both runs,
 * fees, what's included, the venue and runner FAQs, and nothing for the other
 * audiences. Main button: Book Your Run.
 */
export default function RunnersPage() {
  return (
    <div className="theme-light bg-navy text-ink">
      <section className="flex flex-col gap-10 px-[max(20px,2.78vw)] pb-16 pt-[max(120px,9.44vw)]">
        <PageHeading
          title="Runners"
          label="Stallion Marathon, Chapter I: for runners"
          statement={["Run from anywhere in January.", "Then run behind him in March."]}
          aside={
            <CountLedger
              count="7"
              caption="distances, 5 km to 50 km"
              rows={[
                { label: "Virtual Run", value: "19–26 January 2027" },
                { label: "Race Day", value: "14 March 2027" },
                { label: "Virtual from", value: "₹599" },
                { label: "Race day from", value: "₹455 (Stud) · ₹799" },
              ]}
            />
          }
        />
        <div className="flex flex-wrap items-center gap-x-8 gap-y-6">
          <ButtonLink href={bookHref} size="large">
            Book Your Run
          </ButtonLink>
          <NotYou current="/runners" />
        </div>
      </section>

      <Chapters />

      <section aria-labelledby="included-title" className="px-[max(20px,2.78vw)] py-16">
        <div className="grid gap-x-6 gap-y-10 border-y border-ink py-14 lg:grid-cols-12">
          <div className="flex flex-col gap-4 lg:col-span-5">
            <p className="m-0 text-sm text-ink/60">What&rsquo;s included</p>
            <h2 id="included-title" className="display m-0 text-[clamp(32px,3.15vw,60px)] leading-[1.05] tracking-[-0.02em]">
              Bib, medal, T-shirt and more.
            </h2>
            {priceNote && <p className="m-0 text-base text-ink/70">{priceNote}</p>}
          </div>
          <div className="flex flex-col gap-10 lg:col-span-7">
            <div>
              <h3 className="label m-0 mb-4 text-gold">Virtual Run</h3>
              <ul className="m-0 flex list-none flex-col gap-px bg-ink/15 p-0">
                {everyRunnerGets.map((item) => (
                  <li key={item} className="bg-navy py-3 text-lg leading-[1.35]">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="label m-0 mb-4 text-gold">Race Day</h3>
              <dl className="m-0 flex flex-col gap-px bg-ink/15">
                {raceDayIncluded.map((r) => (
                  <div key={r.label} className="grid gap-1 bg-navy py-3 sm:grid-cols-[14rem_1fr] sm:gap-6">
                    <dt className="text-base text-ink/60">{r.label}</dt>
                    <dd className="m-0 text-lg leading-[1.35]">{r.value}</dd>
                  </div>
                ))}
              </dl>
              <Link href="/official-run#packages" className="group mt-5 inline-flex w-fit text-lg underline decoration-gold underline-offset-4">
                <Roll text="See every race-day package" under="text-gold" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <TeaserBand
        id="workshops-teaser"
        figure={String(workshopCount.total)}
        figureCaption={`workshops, ${workshopCount.before} before and ${workshopCount.after} after`}
        lines={["Learn before you run.", "Heal after you finish."]}
        note="Every Virtual Run entry includes one workshop. Standard and Premium race packages include one too."
        cta={{ label: "See all workshops", href: "/workshops" }}
      />

      <section aria-labelledby="venue-title" className="px-[max(20px,2.78vw)] py-16">
        <div className="grid gap-x-6 gap-y-8 border-y border-ink py-14 lg:grid-cols-12">
          <div className="flex flex-col gap-4 lg:col-span-5">
            <p className="m-0 text-sm text-ink/60">Route and venue</p>
            <h2 id="venue-title" className="display m-0 text-[clamp(32px,3.15vw,60px)] leading-[1.05] tracking-[-0.02em]">
              {venue.name}, Hyderabad.
            </h2>
            <p className="m-0 text-lg leading-[1.4] text-ink/75">
              Race day starts and finishes at {venue.fullName} on {venue.date}. The course map for each distance is shared here
              once the route is approved.
            </p>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue.address)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex w-fit text-lg underline decoration-gold underline-offset-4"
            >
              <Roll text="Open in Google Maps" under="text-gold" />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </div>
          <div className="lg:col-span-7">
            <iframe
              title={`Map of ${venue.fullName}`}
              src={`https://www.google.com/maps?q=${encodeURIComponent(venue.address)}&output=embed`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="block aspect-[4/3] w-full border border-ink/30 sm:aspect-video"
            />
          </div>
        </div>
      </section>

      <section aria-labelledby="runner-faq-title" className="px-[max(20px,2.78vw)] pb-[max(96px,8.33vw)] pt-16">
        <h2 id="runner-faq-title" className="display m-0 mb-10 border-b border-ink pb-10 text-[clamp(40px,3.99vw,76px)] leading-none tracking-[-0.02em]">
          Runner questions
        </h2>
        <div className="flex flex-col gap-14">
          {runnerFaqs.map((g, i) => (
            <div key={g.group} className="grid gap-y-4 lg:grid-cols-12 lg:gap-x-6">
              <h3 className="label m-0 text-gold lg:col-span-3">{g.group}</h3>
              <div className="lg:col-span-9">
                <Accordion items={g.items} startIndex={runnerFaqs.slice(0, i).reduce((n, x) => n + x.items.length, 0)} />
              </div>
            </div>
          ))}
        </div>
        <div className="mt-16 flex flex-wrap items-center gap-x-8 gap-y-6">
          <ButtonLink href={bookHref} size="large">
            Book Your Run
          </ButtonLink>
          <NotYou current="/runners" />
        </div>
      </section>
    </div>
  );
}
