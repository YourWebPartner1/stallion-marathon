import type { Metadata } from "next";
import { NotYou } from "@/components/audience";
import { ButtonLink } from "@/components/button-link";
import { FactLedger } from "@/components/official-run";
import { FormBand } from "@/components/form-band";
import { CountLedger, PageHeading } from "@/components/page-heading";
import { RegisterForm } from "@/components/register-form";
import { stableSquadBenefits, volunteerRoles, volunteerShifts } from "@/lib/content";

export const metadata: Metadata = {
  alternates: { canonical: "/stable-squad" },
  title: { absolute: "Join the Stable Squad: Volunteer at Stallion Marathon" },
  description:
    "The Stable Squad is the crew that keeps Stallion Marathon running. Pick a role, see the time commitment and benefits, and sign up.",
};

/**
 * The Stable Squad, the volunteer crew (Maya's change brief, 30 November 2026):
 * roles, time commitment, benefits and the sign-up form, and nothing else.
 */
export default function StableSquadPage() {
  return (
    <div className="theme-light bg-navy text-ink">
      <section className="flex flex-col gap-10 px-[max(20px,2.78vw)] pb-16 pt-[max(120px,9.44vw)]">
        <PageHeading
          title="Stable Squad"
          label="Stallion Marathon volunteers"
          statement={["The crew that keeps", "the race running."]}
          aside={
            <CountLedger
              count={String(volunteerRoles.length)}
              caption="roles, before and on race day"
              rows={[
                { label: "Race day", value: "14 March 2027" },
                { label: "Before race day", value: "January to March 2027" },
                { label: "Benefits", value: `${stableSquadBenefits.length} perks` },
                { label: "Sign up", value: "Form below" },
              ]}
            />
          }
        />
        <div className="flex flex-wrap items-center gap-x-8 gap-y-6">
          <ButtonLink href="#join" size="large">
            Join the Stable Squad
          </ButtonLink>
          <NotYou current="/stable-squad" />
        </div>
      </section>

      <section id="benefits" aria-labelledby="benefits-title" className="scroll-mt-32 px-[max(20px,2.78vw)] py-16">
        <div className="grid gap-x-6 gap-y-10 border-y border-ink py-14 lg:grid-cols-12">
          <div className="flex flex-col gap-4 lg:col-span-4">
            <p className="m-0 text-sm text-ink/60">What you get</p>
            <h2 id="benefits-title" className="display m-0 text-[clamp(32px,3.15vw,60px)] leading-[1.05] tracking-[-0.02em]">
              Stable Squad benefits
            </h2>
          </div>
          <ul className="m-0 grid list-none gap-px bg-ink/15 p-0 sm:grid-cols-2 lg:col-span-8">
            {stableSquadBenefits.map((b, i) => (
              <li key={b} className="flex gap-4 bg-navy p-5 text-lg leading-[1.35]">
                <span aria-hidden className="display text-gold tabular-nums">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="roles" aria-label="Roles and time commitment" className="scroll-mt-32 px-[max(20px,2.78vw)] py-16">
        <FactLedger
          title="Roles and time commitment"
          aside={{ count: String(volunteerRoles.length), caption: volunteerShifts, link: { label: "Join the Stable Squad", href: "#join" } }}
          rows={volunteerRoles}
        />
      </section>

      <section id="join" aria-labelledby="join-title" className="scroll-mt-32 px-[max(20px,2.78vw)] pb-[max(96px,8.33vw)] pt-16">
        <FormBand
          id="join-title"
          eyebrow="Join the Stable Squad"
          title="Help bring Chapter I to life."
          body="Choose the role you would like, and we’ll confirm your role and reporting time."
        >
          <RegisterForm kind="volunteer" />
        </FormBand>
        <div className="mt-12">
          <NotYou current="/stable-squad" />
        </div>
      </section>
    </div>
  );
}
