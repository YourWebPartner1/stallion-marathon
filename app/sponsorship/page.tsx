import type { Metadata } from "next";
import { FormBand } from "@/components/form-band";
import { CountLedger, PageHeading } from "@/components/page-heading";
import { QuoteLink } from "@/components/quote-link";
import { RegisterForm } from "@/components/register-form";
import { site } from "@/lib/content";
import { sponsorBenefits, sponsorBeyond, sponsorContact, sponsorGlance, sponsorReach, sponsorStalls, sponsorTiers } from "@/lib/sponsorship";

export const metadata: Metadata = {
  alternates: { canonical: "/sponsorship" },
  title: { absolute: "Sponsorship | Stallion Marathon" },
  description: "Partner with Stallion Marathon, Hyderabad, 14 March 2027: Prime, Associate, Canopy and Goodie sponsorship, bib collection day stalls and more. Request a quote.",
};

const pad = "px-[max(20px,2.78vw)]";
const h2 = "display m-0 text-[clamp(34px,3.4vw,62px)] leading-[1.05] tracking-[-0.02em]";
const card = "flex flex-col gap-3 border border-[#3b1f8e]/30 bg-white p-6 text-[#1e1146]";

/** Sponsorship (Maya, December 2026): her project document as written, without prices; every option asks for a quote. */
export default function SponsorshipPage() {
  return (
    <div className="theme-light bg-navy text-ink">
      <section className={`${pad} pb-14 pt-[max(120px,9.44vw)]`}>
        <PageHeading
          title="Sponsorship"
          statement={["Partner with a marathon", "led by a stallion."]}
          aside={<CountLedger count="20,000+" caption="runners in Hyderabad" rows={[{ label: "Race day", value: "14 March 2027" }, { label: "Schools", value: "500" }, { label: "Colleges", value: "50" }, { label: "Volunteers", value: "Over 400" }]} />}
        />
      </section>

      <section id="tiers" aria-labelledby="tiers-title" className={`${pad} scroll-mt-28 py-14`}>
        <div className="mb-9 grid gap-x-6 gap-y-4 lg:grid-cols-12">
          <h2 id="tiers-title" className={`${h2} lg:col-span-6`}>
            Partnership opportunities
          </h2>
          <p className="m-0 text-lg leading-[1.45] lg:col-span-6">
            The larger the partnership, the further the programme reaches into schools and colleges, and the greater the contribution to animal care. Amounts are agreed individually with each partner.
          </p>
        </div>
        <ul className="m-0 grid list-none gap-5 p-0 sm:grid-cols-2 xl:grid-cols-4">
          {sponsorTiers.map((t) => (
            <li key={t.name} className={card}>
              <h3 className="m-0 text-[1.55rem] font-bold leading-tight tracking-[-0.01em]">{t.name}</h3>
              <p className="m-0 flex-1 pb-3 text-lg">
                Availability: <strong>{t.available}</strong>
              </p>
              <QuoteLink option={t.name} />
            </li>
          ))}
        </ul>
        <p className="m-0 mt-6 max-w-[60rem] text-lg leading-[1.45]">Sponsors gain exposure on two days: main advertisement on race day, 14 March 2027, and a stall on bib collection day.</p>
      </section>

      <section aria-labelledby="stalls-title" className={`${pad} py-14`}>
        <div className="grid gap-x-12 gap-y-12 lg:grid-cols-2">
          <div>
            <h2 id="stalls-title" className="m-0 mb-5 text-[1.9rem] font-bold leading-tight tracking-[-0.01em]">
              Bib collection day stalls
            </h2>
            <ul className="m-0 flex list-none flex-col gap-px border border-ink/15 bg-ink/15 p-0">
              {sponsorStalls.map((s) => (
                <li key={s} className="flex flex-wrap items-center justify-between gap-3 bg-navy p-4 text-xl font-semibold">
                  {s}
                  <QuoteLink option={`Bib collection day stall, ${s}`} />
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="m-0 mb-5 text-[1.9rem] font-bold leading-tight tracking-[-0.01em]">Sponsorship beyond the marathon</h2>
            <ul className="m-0 flex list-none flex-col gap-px border border-ink/15 bg-ink/15 p-0">
              {sponsorBeyond.map((b) => (
                <li key={b.name} className="flex flex-col gap-3 bg-navy p-4">
                  <h3 className="m-0 text-xl font-semibold">{b.name}</h3>
                  <p className="m-0 text-lg leading-[1.4]">{b.body}</p>
                  <QuoteLink option={b.name} className="w-fit" />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section aria-labelledby="receive-title" className={`${pad} py-14`}>
        <h2 id="receive-title" className={`${h2} mb-9`}>
          What partners receive
        </h2>
        <dl className="m-0 grid gap-px border border-ink/15 bg-ink/15 md:grid-cols-2 xl:grid-cols-3">
          {sponsorBenefits.map((b) => (
            <div key={b.label} className="bg-navy p-6">
              <dt className="text-[1.35rem] font-bold leading-tight">{b.label}</dt>
              <dd className="m-0 mt-2 text-lg leading-[1.45]">{b.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="why-title" className={`${pad} py-14`}>
        <div className="grid gap-x-12 gap-y-10 border-t border-ink pt-12 lg:grid-cols-12">
          <div className="flex flex-col gap-5 text-lg leading-[1.55] lg:col-span-7">
            <h2 id="why-title" className={h2}>
              Why this event
            </h2>
            <p className="m-0">
              The stallion stands for strength, discipline and freedom. It gives the event its name and its question: How’s your horsepower? Every participant, from 1 km for kids and a first-time 5 km walker to a seasoned runner covering 50 km, is invited to measure their own strength in a field led by a stallion. <strong>As we believe, after religion, nature is the only thing that can heal you.</strong>
            </p>
            <p className="m-0">
              Stallion Marathon is also a social initiative. We are a private company, but our purpose goes beyond animal care. We teach students about life beyond humans, from animal welfare to wildlife conservation. This campaign is close to our hearts: we believe any good change, in perspective on nature or in education of any kind, happens best in a child’s early growth years. So we take hands-on workshops to around 60,000 students across 500 schools and 50 colleges, and we commit a portion of our profit to NGO partners working in animal care.
            </p>
            <p className="m-0">
              <strong>Connecting work efficiency to animal care.</strong> The Stallion Marathon is a campaign, not only a race. Its workshops on work efficiency and animal welfare are open to every citizen with the drive to grow and the need for direction. Taking part helps each participant answer three questions: Who am I? What am I? What can I become?
            </p>
          </div>
          <div className="lg:col-span-5">
            <h2 className="m-0 mb-4 text-[1.9rem] font-bold leading-tight tracking-[-0.01em]">At a glance</h2>
            <dl className="m-0 border-t border-ink/20">
              {sponsorGlance.map((g) => (
                <div key={g.label} className="grid grid-cols-[7.5rem_1fr] gap-4 border-b border-ink/20 py-3 text-lg leading-[1.35]">
                  <dt className="text-ink/75">{g.label}</dt>
                  <dd className="m-0 font-semibold">{g.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section aria-labelledby="reach-title" className={`${pad} py-14`}>
        <h2 id="reach-title" className={`${h2} mb-9`}>
          Reach and impact
        </h2>
        <ul className="m-0 grid list-none gap-px border border-ink/15 bg-ink/15 p-0 sm:grid-cols-2 xl:grid-cols-4">
          {sponsorReach.map((r) => (
            <li key={r.who} className="flex flex-col gap-2 bg-navy p-6 text-lg leading-[1.4]">
              <strong className="text-[1.5rem] leading-tight">{r.reach}</strong>
              <span className="font-semibold">{r.who}</span>
              <span>{r.outcome}</span>
            </li>
          ))}
        </ul>
        <p className="m-0 mt-6 max-w-[60rem] text-lg leading-[1.45]">
          Based on the organisers’ research, this is the first marathon of its kind, placing Telangana’s startup culture on a new stage. Every contribution is accounted for: a post-event report sets out reach, participation and NGO contributions.
        </p>
      </section>

      <section id="quote" aria-labelledby="quote-title" className={`${pad} scroll-mt-24 pb-[max(96px,8.33vw)] pt-14`}>
        <FormBand id="quote-title" eyebrow="Sponsorship" title="Request a quote" body="Tell us what interests you, and we’ll send you a quote.">
          <RegisterForm kind="sponsor" />
          <p className="m-0 mt-8 border-t border-ink/20 pt-6 text-lg leading-[1.5]">
            To discuss a partnership, contact {sponsorContact.name}, {sponsorContact.role}, on{" "}
            <a href={`tel:+91${sponsorContact.phone}`} className="whitespace-nowrap font-semibold underline underline-offset-4">
              {sponsorContact.phoneDisplay}
            </a>{" "}
            or{" "}
            <a href={`mailto:${site.email}`} className="font-semibold underline underline-offset-4">
              {site.email}
            </a>
            .
          </p>
        </FormBand>
      </section>
    </div>
  );
}
