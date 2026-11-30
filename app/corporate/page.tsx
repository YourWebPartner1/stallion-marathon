import type { Metadata } from "next";
import { ChallengeGrid, PrizePanel } from "@/components/challenges";
import { NotYou } from "@/components/audience";
import { ButtonLink } from "@/components/button-link";
import { FactLedger } from "@/components/official-run";
import { FormBand } from "@/components/form-band";
import { CountLedger, PageHeading } from "@/components/page-heading";
import { RegisterForm } from "@/components/register-form";
import { challengeHref, challengeSteps, challenges, givingShare, site } from "@/lib/content";

export const metadata: Metadata = {
  alternates: { canonical: "/corporate" },
  title: { absolute: "For Companies: Team Entries, Sponsorship and CSR | Stallion Marathon" },
  description:
    "Bring your team to Stallion Marathon: team entries, sponsorship, brand visibility, employee wellness, CSR with NGO partners and the Sector Challenges.",
};

// Short labels for the four entry steps; the sentences are the confirmed wording.
const stepLabels = ["Register", "Book", "Count", "Announce"];

const waysToPartner = [
  {
    label: "Corporate team entries",
    value: "Book your whole team into the Virtual Run or Race Day. Team names go in the booking form, so every entry counts for your organisation.",
  },
  {
    label: "Sponsorship",
    value: "Want to sponsor Chapter I? Fill in the form below and we'll share the details with you.",
  },
  {
    label: "Brand visibility",
    value: "Your brand in front of runners, families, schools and NGO partners across the virtual run, race day and our channels. What you get depends on the tier.",
  },
  {
    label: "Employee wellness",
    value: "A date your people train for together: a fitness goal, a team day out at Gachibowli Stadium and workshops with the Stallion team.",
  },
  {
    label: "CSR and NGO tie-in",
    value: `${givingShare} of Stallion's profits go to animal care and NGO partners. Run your CSR alongside them, with work your team can see and join.`,
  },
];

/**
 * Companies (Maya's change brief, 30 November 2026): team entries, sponsorship,
 * brand visibility, employee wellness, CSR and the Sector Challenges, with the
 * "Partner with us" form. Nothing for runners, schools or volunteers.
 */
export default function CorporatePage() {
  return (
    <div className="theme-light bg-navy text-ink">
      <section className="flex flex-col gap-10 px-[max(20px,2.78vw)] pb-16 pt-[max(120px,9.44vw)]">
        <PageHeading
          title="Companies"
          label="Stallion Marathon, Chapter I: for companies"
          statement={["Your team runs on deadlines.", "Give them a finish line."]}
          aside={
            <CountLedger
              count={String(waysToPartner.length)}
              caption="ways to partner, plus four Sector Challenges"
              rows={[
                { label: "Team entries", value: "Virtual Run and Race Day" },
                { label: "Sponsorship", value: "Enquire below" },
                { label: "HR Champion prize", value: "₹50,000" },
                { label: "Giving back", value: `${givingShare} of profits` },
              ]}
            />
          }
        />
        <div className="flex flex-wrap items-center gap-x-8 gap-y-6">
          <ButtonLink href="#partner" size="large">
            Partner with us
          </ButtonLink>
          <NotYou current="/corporate" />
        </div>
      </section>

      <section id="ways" aria-label="Ways to partner" className="scroll-mt-32 px-[max(20px,2.78vw)] py-16">
        <FactLedger
          title="Ways to partner"
          aside={{ count: String(waysToPartner.length), caption: "Pick one or combine them", link: { label: "Partner with us", href: "#partner" } }}
          rows={waysToPartner}
        />
      </section>

      <section id="partner" aria-labelledby="partner-title" className="scroll-mt-32 px-[max(20px,2.78vw)] py-16">
        <FormBand
          id="partner-title"
          eyebrow="Partner with us"
          title="Let’s talk about your team."
          body={`Tell us what you're interested in and we'll get back to you. You can also email ${site.sponsorEmail}.`}
        >
          <RegisterForm kind="partner" />
        </FormBand>
      </section>

      <section id="challenges" aria-label="About the challenges" className="scroll-mt-32 px-[max(20px,2.78vw)] py-16">
        <div className="grid gap-y-6 border-y border-ink py-14 lg:grid-cols-12 lg:gap-x-6">
          <p className="m-0 text-sm text-ink/60 lg:col-span-3">Sector Challenges</p>
          <p className="display m-0 text-[clamp(24px,1.89vw,36px)] leading-[1.25] lg:col-span-6">
            Stallion Marathon Sector Challenges turn team spirit into a friendly contest. Register your organisation, get your people booked,
            and compete against others in your sector. HR leaders, this one is yours to win.
          </p>
        </div>
      </section>

      <section aria-label="The prize" className="px-[max(20px,2.78vw)] py-16">
        <PrizePanel />
      </section>

      <section aria-labelledby="field-title" className="px-[max(20px,2.78vw)] py-16">
        <div className="mb-10 grid gap-y-4 border-b border-ink pb-10 lg:grid-cols-12 lg:gap-x-6">
          <h2 id="field-title" className="display m-0 text-[clamp(40px,3.99vw,76px)] leading-none tracking-[-0.02em] lg:col-span-7">
            Find your field
          </h2>
          <p className="m-0 self-end text-base leading-[1.3] text-ink/60 lg:col-span-5 lg:col-start-8 lg:text-right">
            Headcount categories: organisations compete within their size band of 1,000 to 4,999, 5,000 to 9,999, or
            10,000 or more people.
          </p>
        </div>
        <ChallengeGrid />
      </section>

      <section aria-label="How to enter" className="px-[max(20px,2.78vw)] py-16">
        <FactLedger
          title="How to enter"
          aside={{
            count: String(challengeSteps.length),
            caption: `Steps · ${challenges.length} challenges`,
            link: { label: "Register your organisation", href: challengeHref },
          }}
          rows={challengeSteps.map((s, i) => ({ label: stepLabels[i] ?? `Step ${i + 1}`, value: s }))}
        />
      </section>

      <section id="register-organisation" aria-labelledby="organisation-title" className="scroll-mt-32 px-[max(20px,2.78vw)] pb-[max(64px,5vw)] pt-8">
        <FormBand
          id="organisation-title"
          eyebrow="Sector Challenges"
          title="Register your organisation."
          body="For the HR lead of a company, hospital, pharmacy or bank."
        >
          <RegisterForm kind="organisation" />
        </FormBand>
      </section>

      {/* Item #39: ready-made material for HR leads (made by scripts/hr-kit.mjs). */}
      <section id="hr-kit" aria-labelledby="hr-kit-title" className="scroll-mt-32 px-[max(20px,2.78vw)] pb-[max(96px,8.33vw)]">
        <div className="grid gap-y-6 border-y border-ink py-12 lg:grid-cols-12 lg:gap-x-6">
          <div className="flex flex-col gap-3 lg:col-span-5">
            <p className="m-0 text-sm text-ink/60">For HR leads</p>
            <h2 id="hr-kit-title" className="display m-0 text-[clamp(32px,3vw,56px)] leading-none">
              The HR kit
            </h2>
            <p className="m-0 text-base leading-[1.45] text-ink/75">
              Everything you need to get your colleagues booking: share it on email, print the poster, or show the pitch to your management.
            </p>
          </div>
          <ul className="m-0 grid list-none gap-px bg-ink/15 p-px sm:grid-cols-3 lg:col-span-7">
            {[
              { href: "/challenges/stallion-hr-pitch.pdf", title: "One-page pitch", note: "PDF, for HR and management" },
              { href: "/challenges/stallion-hr-poster.pdf", title: "Office poster", note: "PDF, A4, to print" },
              { href: "/challenges/stallion-hr-email.txt", title: "Email to staff", note: "Text, ready to copy and send" },
            ].map((d) => (
              <li key={d.href} className="bg-navy">
                <a href={d.href} download className="group flex h-full flex-col gap-2 p-5 no-underline hover:bg-navy-800">
                  <span className="label text-gold">Download</span>
                  <span className="display text-[clamp(22px,1.7vw,30px)] leading-[1.1] text-ink">{d.title}</span>
                  <span className="text-sm text-ink/60">{d.note}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-12">
          <NotYou current="/corporate" />
        </div>
      </section>
    </div>
  );
}
