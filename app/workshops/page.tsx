import type { Metadata } from "next";
import { ButtonLink } from "@/components/button-link";
import { PublicWorkshopTimes } from "@/components/public-workshop-times";
import { FactLedger } from "@/components/official-run";
import { PawMemories } from "@/components/paw-memories";
import { WorkshopPhotos } from "@/components/workshop-photos";
import { CountLedger, PageHeading } from "@/components/page-heading";
import { WorkshopGrid } from "@/components/workshop-grid";
import { publicWorkshops } from "@/lib/book-slots";
import { numberWord, TBA, workshopCount, workshops, natureWeek } from "@/lib/content";

// "To fill before launch" from the content document, in its order.
const details = [
  { label: "Dates", value: "Coming soon", note: "For the runners’ other workshops" },
  { label: "Venue", value: TBA, note: "In Hyderabad" },
  { label: "Speakers", value: TBA },
  { label: "Seat limits", value: TBA, note: "Per session; groups of 30 to 100" },
  { label: "Race Day runners", value: TBA, note: "Whether race-day runners also attend free" },
];

export const metadata: Metadata = {
  alternates: { canonical: "/workshops" },
  title: { absolute: "Free Running and Wellbeing Workshops | Stallion Marathon" },
  description: `${numberWord(workshopCount.total)} free workshops on running, health, wildlife, work skills and safety for virtual run participants.`,
};

/** Workshops, in the reference's inner-page layout: heading with a ledger, a short intro, then the filterable grid. */
export default function WorkshopsPage() {
  const before = workshops.filter((w) => w.phase === "before").length;
  const after = workshops.length - before;
  return (
    <div className="theme-light bg-navy text-ink">
      <section className="px-[max(20px,2.78vw)] pb-16 pt-[max(120px,9.44vw)]">
        <PageHeading
          title="Workshops"
          statement={["Learn before you run.", "Learn after you finish."]}
          aside={
            <CountLedger
              count={String(workshops.length)}
              caption="free sessions, in Hyderabad"
              rows={[
                { label: "Before the run", value: String(before).padStart(2, "0") },
                { label: "After the run", value: String(after).padStart(2, "0") },
                { label: "Group size", value: "30 to 100" },
                { label: "Cost", value: "Free" },
              ]}
            />
          }
        />
      </section>

      <section aria-label="About the workshops" className="px-[max(20px,2.78vw)] py-16">
        <div className="grid gap-y-6 border-y border-ink py-14 lg:grid-cols-12 lg:gap-x-6">
          <p className="m-0 text-sm text-ink/60 lg:col-span-3">The Stallion workshop series</p>
          <p className="display m-0 text-[clamp(24px,1.89vw,36px)] leading-[1.25] lg:col-span-6">
            A race is one day. These workshops are for the rest of your life. Small groups of 30 to 100, led by people who
            know the subject. Free for every Stallion Virtual Run participant who can join us in Hyderabad.
          </p>
          <p className="m-0 self-end text-base leading-[1.3] text-ink/60 lg:col-span-3 lg:text-right">
            Dates for these workshops are coming soon. Reserve your seat now and we&rsquo;ll be in touch.
          </p>
        </div>
      </section>

      {/* Maya, December 2026: workshops open to people who are not running. */}
      <section aria-labelledby="public-workshops-title" className="px-[max(20px,2.78vw)] py-16">
        <div className="grid gap-x-12 gap-y-8 lg:grid-cols-12">
          <div className="flex flex-col gap-4 lg:col-span-6">
            <h2 id="public-workshops-title" className="display m-0 text-[clamp(34px,3.4vw,62px)] leading-[1.05] tracking-[-0.02em]">
              Workshops for everyone
            </h2>
            <p className="m-0 text-xl font-semibold">{publicWorkshops.natureDates} and {publicWorkshops.dates}</p>
            <p className="m-0 max-w-xl text-lg leading-[1.45]">
              Not running? These are for you. Birds and butterflies with WildTales Foundation in January, then animal care and personal hygiene in February, in small batches. Most are at Lemerian Workin Café, and some at T-Hub.
            </p>
          </div>
          <div className="lg:col-span-6">
            <PublicWorkshopTimes />
            <ButtonLink href="/book/workshops" className="w-fit max-sm:w-full">
              Reserve my seat
            </ButtonLink>
          </div>
        </div>
      </section>

      <section aria-labelledby="all-workshops-title" className="px-[max(20px,2.78vw)] py-16">
        <h2 id="all-workshops-title" className="display m-0 mb-10 border-b border-ink pb-10 text-[clamp(40px,3.99vw,76px)] leading-none tracking-[-0.02em]">
          All workshops
        </h2>
        <WorkshopGrid workshops={workshops} />
      </section>

      <WorkshopPhotos />

      <PawMemories />

      <section id="nature-week" aria-label={natureWeek.title} className="scroll-mt-32 px-[max(20px,2.78vw)] py-16">
        <FactLedger
          title="Nature Week"
          aside={{ count: String(natureWeek.activities.length), caption: `${natureWeek.title}, with ${natureWeek.by}. At ${natureWeek.venue}. ${natureWeek.price}; free with a Stallion race package. ${natureWeek.pending}`, link: { label: "Reserve a seat", href: "/book/workshops" } }}
          rows={natureWeek.activities}
        />
        <div className="mt-10 grid gap-y-4 border-t border-ink pt-8 lg:grid-cols-12 lg:gap-x-6">
          <dl className="m-0 flex flex-col gap-3 text-sm lg:col-span-3">
            <div>
              <dt className="text-ink/60">With</dt>
              <dd className="m-0 text-base">{natureWeek.by}</dd>
            </div>
            <div>
              <dt className="text-ink/60">Where</dt>
              <dd className="m-0 text-base">{natureWeek.venue}</dd>
            </div>
            <div>
              <dt className="text-ink/60">Cost</dt>
              <dd className="m-0 text-base">
                {natureWeek.price}
                <br />
                <strong className="font-semibold">{natureWeek.freeFor}</strong>
              </dd>
            </div>
          </dl>
          <p className="m-0 text-lg leading-[1.45] lg:col-span-6">{natureWeek.intro}</p>
          <p className="m-0 self-end text-base leading-[1.4] text-ink/60 lg:col-span-3">{natureWeek.outcomes}</p>
        </div>
      </section>

      <section aria-label="The details" className="px-[max(20px,2.78vw)] pb-[max(96px,8.33vw)] pt-16">
        <FactLedger
          title="The details"
          aside={{ count: String(details.length), caption: "Announced before the workshops", link: { label: "Read the FAQ", href: "/faq" } }}
          rows={details}
        />
      </section>
    </div>
  );
}
